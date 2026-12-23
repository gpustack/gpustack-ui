import { getCurrentOrg } from '@/atoms/user';
import { useIntl } from '@umijs/max';
import { message } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { queryGPUList, queryModelsInstances } from '../../apis';
import { identifyRecipes, queryRecipe } from '../../apis/recipes';
import { RecipeDetail } from '../../config/recipes';
import { ListItem } from '../../config/types';
import {
  MemberPlacement,
  VariantFormValues,
  deploymentToForm,
  gpuModel,
  hasOmittedRoleSettings,
  withoutDeploymentEnv
} from './custom-recipe';
import RecipeVariantDrawer from './recipe-variant-drawer';
import { saveCustomVariant } from './save-variant';

interface SaveState {
  open: boolean;
  recipe?: RecipeDetail;
  initialValues?: VariantFormValues;
  // What the configuration cannot carry of the deployment.
  notice?: string;
}

/**
 * "Save as recipe" for a running deployment: its configuration, on the card
 * and count each member was placed on, opened in the recipe drawer to add to
 * the recipe of its model, or to a new one.
 */
const useSaveAsRecipe = () => {
  const intl = useIntl();
  const [state, setState] = useState<SaveState>({ open: false });
  // Mounted on first use: most lists never save one.
  const [mounted, setMounted] = useState(false);

  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    []
  );
  const close = () => {
    request.current++;
    setState({ open: false });
  };
  const initialValues = useMemo(
    () => state.initialValues && withoutDeploymentEnv(state.initialValues),
    [state.initialValues]
  );

  const placements = async (model: ListItem) => {
    const [instances, gpus] = await Promise.all([
      queryModelsInstances({ page: -1, model_id: model.id }),
      queryGPUList({ page: -1, cluster_id: model.cluster_id })
    ]);
    const byCard = new Map(
      (gpus.items || []).map((gpu) => [`${gpu.worker_id}:${gpu.index}`, gpu])
    );
    const placed: Record<string, MemberPlacement> = {};
    (instances.items || []).forEach((instance) => {
      const role = instance.role || '';
      const card = byCard.get(
        `${instance.worker_id}:${instance.gpu_indexes?.[0]}`
      );
      if (placed[role] || !card || !instance.gpu_indexes?.length) {
        return;
      }
      const subordinates = instance.distributed_servers?.subordinate_workers;
      placed[role] = {
        vendor: card.vendor?.toLowerCase() || '',
        model: gpuModel(card.name),
        gpu_count: instance.gpu_indexes.length,
        worker_count: 1 + (subordinates?.length || 0)
      };
    });
    return placed;
  };

  const open = async (model: ListItem) => {
    const ticket = ++request.current;
    try {
      const [placed, identified] = await Promise.all([
        placements(model),
        identifyRecipes({
          source: model.source,
          huggingface_repo_id: model.huggingface_repo_id,
          model_scope_model_id: model.model_scope_model_id,
          // Saving uses the active management scope, including the platform view.
          local_path: model.local_path
        })
      ]);
      if (ticket !== request.current) return;
      const exact = (identified.matches || []).filter(
        (m) => m.matched_by === 'repo_id'
      );
      const recipe =
        exact.length === 1 ? await queryRecipe(exact[0].recipe.id) : undefined;
      if (ticket !== request.current) return;
      setMounted(true);
      setState({
        open: true,
        recipe,
        initialValues: deploymentToForm(model, placed),
        notice: [
          intl.formatMessage(
            { id: 'models.recipe.manage.visibility' },
            {
              scope:
                getCurrentOrg()?.name ||
                intl.formatMessage({ id: 'models.recipe.manage.platform' })
            }
          ),
          hasOmittedRoleSettings(model) &&
            intl.formatMessage({
              id: 'models.recipe.manage.omittedRoleSettings'
            })
        ]
          .filter(Boolean)
          .join(' ')
      });
    } catch {
      // The request client reports failures. Leave the current drawer untouched.
    }
  };

  const handleOk = async (values: VariantFormValues) => {
    const ticket = request.current;
    try {
      await saveCustomVariant({ values, recipe: state.recipe });
    } catch {
      // The request client reports failures. Keep the draft available for retry.
      return;
    }
    if (ticket !== request.current) return;
    message.success(intl.formatMessage({ id: 'common.message.success' }));
    close();
  };

  const drawer = mounted && (
    <RecipeVariantDrawer
      open={state.open}
      title={intl.formatMessage({
        id: 'models.recipe.manage.saveFromDeployment'
      })}
      recipe={state.recipe}
      initialValues={initialValues}
      deployment={state.initialValues}
      takenNames={(state.recipe?.variants || []).map((v) => v.name)}
      notice={state.notice}
      onCancel={close}
      onOk={handleOk}
    />
  );

  return { open, drawer };
};

export default useSaveAsRecipe;
