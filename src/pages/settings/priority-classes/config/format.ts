// A class is named the way a code identifier is, lowercase; what a person
// reads is capitalised. Only the first letter: ``night-batch`` stays one word
// with its dash, and no other spelling is invented.
export const formatPriorityClassName = (name: string): string =>
  name ? name.charAt(0).toUpperCase() + name.slice(1) : name;

// The classes every deployment has, as the server seeds them. Each carries
// a description of where in the queue it puts a request, which a name alone
// does not say; an operator's own description, when written, replaces it.
export const BUILTIN_PRIORITY_CLASS_DESCRIPTION_IDS: Record<string, string> = {
  urgent: 'gateway.priorityClasses.builtin.urgent',
  elevated: 'gateway.priorityClasses.builtin.elevated',
  baseline: 'gateway.priorityClasses.builtin.baseline',
  deferred: 'gateway.priorityClasses.builtin.deferred'
};

export const builtinPriorityClassDescriptionId = (
  name: string
): string | undefined => BUILTIN_PRIORITY_CLASS_DESCRIPTION_IDS[name];
