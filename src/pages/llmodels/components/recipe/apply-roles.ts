import { rolesSpecToForm } from '../../forms/roles/transform';

interface RecipeGroupForm {
  getFieldValue: (name: any) => any;
  setFieldValue: (name: any, value: any) => void;
  // The form's own PD switch; false when it is not there to act.
  setPDEnabled?: (
    next: boolean,
    isCurrent?: () => boolean,
    install?: () => void
  ) => Promise<boolean>;
}

const isGroup = (fields: Record<string, any>) => !!fields.roles?.length;

const pdOn = (form: RecipeGroupForm) =>
  !!form.getFieldValue('roles')?.length ||
  !!form.getFieldValue('disaggregation');

/**
 * Restore the ordinary fields before applying another recipe, even for
 * PD-to-PD changes. Each group owns its own snapshot, deployment environment
 * and mode resolver. Unmounting its body cancels pending resolutions.
 */
export const leaveRecipeGroup = async (
  form: RecipeGroupForm,
  isCurrent: () => boolean = () => true
) => {
  if (!isCurrent() || !pdOn(form)) {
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
  isCurrent: () => boolean = () => true,
  onEnter?: () => void
) => {
  if (!isGroup(fields)) {
    return;
  }
  // Let the backend switch mount first. Install the group only once its
  // mode catalog is ready, in the same action that enables PD.
  await new Promise((resolve) => setTimeout(resolve, 0));
  if (!isCurrent()) return;
  const install = () => {
    onEnter?.();
    form.setFieldValue('disaggregation', fields.disaggregation);
    form.setFieldValue('roles', rolesSpecToForm(fields.roles));
  };
  if (!(await form.setPDEnabled?.(true, isCurrent, install)) && isCurrent()) {
    install();
  }
};
