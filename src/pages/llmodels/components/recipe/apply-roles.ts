import { rolesSpecToForm } from '../../forms/roles/transform';

interface RecipeGroupForm {
  getFieldValue: (name: any) => any;
  setFieldValue: (name: any, value: any) => void;
  // The form's own PD switch; false when it is not there to act.
  setPDEnabled?: (next: boolean, isCurrent?: () => boolean) => Promise<boolean>;
}

const isGroup = (fields: Record<string, any>) => !!fields.roles?.length;

const pdOn = (form: RecipeGroupForm) =>
  !!form.getFieldValue('roles')?.length ||
  !!form.getFieldValue('disaggregation');

/**
 * Before a configuration's model-level fields are written: leave the
 * prefill/decode group a previous configuration set up, when this one has
 * none. Turning PD off restores the model-level fields stashed when it went
 * on, so it has to happen first or it would overwrite the new ones.
 */
export const leaveRecipeGroup = async (
  form: RecipeGroupForm,
  fields: Record<string, any>,
  isCurrent: () => boolean = () => true
) => {
  if (isGroup(fields) || !pdOn(form)) {
    return;
  }
  if (!(await form.setPDEnabled?.(false, isCurrent)) && isCurrent()) {
    form.setFieldValue('roles', null);
    form.setFieldValue('disaggregation', null);
  }
};

/**
 * After a configuration's model-level fields are written: set up its
 * prefill/decode group. Turned on through the form's switch, which stashes
 * the model-level fields for when PD turns off and hands the roles their
 * place; without the switch, the roles alone are written and the switch
 * picks them up when it mounts.
 */
export const enterRecipeGroup = async (
  form: RecipeGroupForm,
  fields: Record<string, any>,
  isCurrent: () => boolean = () => true
) => {
  if (!isGroup(fields)) {
    return;
  }
  form.setFieldValue('disaggregation', fields.disaggregation);
  form.setFieldValue('roles', rolesSpecToForm(fields.roles));
  // Let the form re-render with the configuration's backend first: the
  // switch acts on the backend and cluster it last rendered with.
  await new Promise((resolve) => setTimeout(resolve, 0));
  if (isCurrent()) await form.setPDEnabled?.(true, isCurrent);
};
