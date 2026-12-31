import type { ReactNode } from 'react';
import { getGPUStackPlugin } from './index';

/**
 * An entry a plugin adds to a menu of the deployments page. `after-edit` puts
 * it right after `Edit`; the default is before the destructive entries. With the
 * key of an entry the page has, it takes over what that one does.
 */
interface PluginAction {
  key: string;
  labelId: string;
  icon?: ReactNode;
  placement?: 'after-edit' | 'before-danger';
}

export interface PluginDeploymentAction<T = any> extends PluginAction {
  show?: (record: T) => boolean;
  onClick: (
    record: T,
    host: {
      edit: () => void;
      /** Opens the detail page on a tab, and on a section of it. */
      openDetail: (tab: string, section?: string) => void;
    }
  ) => void | Promise<void>;
}

export interface PluginDeploymentBatchAction<T = any> extends Omit<
  PluginAction,
  'placement'
> {
  onClick: (
    records: T[],
    host: { refresh: () => void }
  ) => void | Promise<void>;
}

/**
 * What a plugin contributes to the deployments page beyond the components it
 * registers. It lives under `llmodels` of the plugin, and a page without a
 * plugin reads an empty object.
 *
 * Records and form values are `any` on purpose: a plugin is built apart from
 * this repository, and adds fields of its own to both.
 */
export interface DeploymentsPlugin {
  rowActions?: PluginDeploymentAction[];
  /** Subscribe the menu to visibility changes. Dispatch still checks rowActions. */
  useRowActions?: () => PluginDeploymentAction[];
  batchActions?: PluginDeploymentBatchAction[];
  /** Whether the replica count of a row is not the user's to type. */
  isReplicaCountManaged?: (record: any) => boolean;
  /**
   * Whether a row without replicas opens anyway, to tell why it has none.
   * A row with replicas always opens.
   */
  opensWithoutReplicas?: (record: any) => boolean;
  /**
   * What else decides the replicas of a row. A count typed into the row is
   * only saved while this is still what the server holds.
   */
  shownScaling?: (record: any) => unknown;
  /** The locale ids of the titles of the plugin's tabs on the detail page. */
  detailTabLabels?: { scaling?: string; benchmark?: string };
  /**
   * Whether a deployment that is not currently servable can still open in the
   * Playground (for example, an autoscaled deployment resting at zero that
   * wakes automatically on request).
   */
  canOpenInPlayground?: (record: any) => boolean;
  /**
   * Saves an edit, e.g. with a precondition. `record` is what the form was
   * opened with, `load` reads the deployment as it is now, and `save` sends the
   * request with the options given to it. A rejection keeps the form open with
   * its values; the plugin tells the user why, the page says nothing.
   */
  saveEdit?: (params: {
    record: any;
    data: any;
    load: () => Promise<any>;
    save: (options?: Record<string, any>) => Promise<any>;
  }) => Promise<any>;
  /**
   * Creates a deployment, e.g. after the user agreed to what it does to
   * others. `save` sends the request with the options given to it. A rejection
   * keeps the form open with its values.
   */
  saveCreate?: (params: {
    data: any;
    save: (options?: Record<string, any>) => Promise<any>;
  }) => Promise<any>;
  /** The fields of the plugin's own sections of the deployment form. */
  form?: {
    /** Their top-level names. They describe no change of the instances. */
    fields: string[];
    toFormValues?: (initialValues: Record<string, any>) => Record<string, any>;
    /**
     * @param payload What the form submits without the plugin.
     * @param values Every value in the form, shown or not.
     */
    toPayload?: (
      payload: Record<string, any>,
      values: Record<string, any>,
      context: { isEdit: boolean; initialValues?: Record<string, any> }
    ) => Record<string, any>;
    /**
     * What the compatibility check looks at instead of `values`, e.g. without
     * settings that do not apply. A submit goes through `toPayload` only.
     */
    toEvaluation?: (values: Record<string, any>) => Record<string, any>;
    /**
     * Whether the field at `name` is one the plugin puts in the scheduling
     * panel, which then opens when the field has an error.
     */
    isSchedulingField?: (
      name: (string | number)[],
      values: Record<string, any>
    ) => boolean;
  };
}

export const getDeploymentsPlugin = (): DeploymentsPlugin =>
  getGPUStackPlugin()?.llmodels ?? {};

export const opensWithoutReplicas = (record: any): boolean =>
  !!getDeploymentsPlugin().opensWithoutReplicas?.(record);

export const canOpenDeploymentInPlayground = (record: any): boolean =>
  !!getDeploymentsPlugin().canOpenInPlayground?.(record);

export const isPluginFormField = (name: unknown): boolean =>
  !!getDeploymentsPlugin().form?.fields.includes(`${name}`.split('.')[0]);

export const isPluginSchedulingField = (
  name: (string | number)[],
  values: Record<string, any>
): boolean => !!getDeploymentsPlugin().form?.isSchedulingField?.(name, values);

/** Whether a plugin replaces or fills the component slot `name`. */
export const hasPluginComponent = (name: string): boolean =>
  !!getGPUStackPlugin()?.components?.[name];

/** What every entry of a menu has, whoever adds it. */
type MenuEntry = {
  key: string;
  label?: ReactNode;
  icon?: ReactNode;
};

/** Places entries beside their anchor, appending when the anchor is absent. */
export const withPluginActions = <T extends MenuEntry>(
  actions: T[],
  entries: PluginAction[]
): (T | MenuEntry)[] => {
  const added = entries.filter(
    (entry) => !actions.some(({ key }) => key === entry.key)
  );
  if (!added.length) return actions;
  const toItem = ({ key, labelId, icon }: PluginAction): MenuEntry => ({
    key,
    label: labelId,
    icon
  });
  const afterEdit = added.filter((item) => item.placement === 'after-edit');
  const others = added.filter((item) => item.placement !== 'after-edit');
  const result: (T | MenuEntry)[] = [...actions];
  const edit = result.findIndex(({ key }) => key === 'edit');
  result.splice(
    edit < 0 ? result.length : edit + 1,
    0,
    ...afterEdit.map(toItem)
  );
  const danger = result.findIndex(({ key }) => key === 'delete');
  result.splice(danger < 0 ? result.length : danger, 0, ...others.map(toItem));
  return result;
};
