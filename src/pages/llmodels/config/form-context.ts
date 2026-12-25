import { PageActionType } from '@/config/types';
import React from 'react';
import type { BackendSwitchBaseline } from '../forms/backend-switch-confirm';
import { RecipeFit, RecipeOptionItem } from './recipes';
import { BackendOption, ClusterOption, DeployFormKey, FormData } from './types';

type EmptyObject = Record<never, never>;

type CascaderOption<T extends object = EmptyObject> = {
  label: string;
  value: string | number;
  parent?: boolean;
  disabled?: boolean;
  index?: number;
  children?: CascaderOption<T>[];
} & Partial<T>;

interface FormContextProps {
  isGGUF?: boolean;
  formKey: DeployFormKey;
  source: string;
  action: PageActionType;
  realAction?: PageActionType;
  gpuOptions: CascaderOption[];
  vendorsByCluster?: Record<number, string[]>;
  workerLabelOptions: CascaderOption[];
  gpuLabelOptions?: CascaderOption[];
  // The cluster dropdown's own options: fields deeper in the form read the
  // selected cluster's `provider` off this list to gate what it can offer.
  clusterList: ClusterOption[];
  backendOptions: {
    label: string;
    value: string;
    title?: string;
    options: BackendOption[];
  }[];
  flatBackendOptions: BackendOption[];
  initialValues?: FormData; // for editing model
  modelContextData?: Record<string, any>;
  submitAttempted?: boolean;
  clearCacheFormValues?: () => void;
  imageModePicked: boolean;
  setImageModePicked: React.Dispatch<React.SetStateAction<boolean>>;
  onValuesChange?: (changedValues: any, allValues: any) => void;
  onBackendChange: (
    backend: string,
    option: any,
    isCurrent?: () => boolean
  ) => void | Promise<void>;
  getBackendSwitchBaseline?: () => BackendSwitchBaseline;
  // Manual edits take precedence over a pending default recipe.
  recipeEdited?: React.MutableRefObject<boolean>;
  onRecipeApply?: () => void;
  // Turns prefill/decode disaggregation on or off as the form's own switch
  // does; false when the switch has not rendered to act.
  setPDEnabled?: (
    next: boolean,
    isCurrent?: () => boolean,
    install?: () => void
  ) => Promise<boolean>;
}

/** The recipe configuration a catalog deployment is set up with. */
export interface CatalogRecipeConfig {
  // The configurations offered, and the one applied by ``optionKey``.
  options?: RecipeOptionItem[];
  value?: string;
  // The one applied was changed in the builder from how it is written.
  adjusted?: boolean;
  fit?: RecipeFit;
  // What the configuration needs that the cluster does not give it.
  notices?: string[];
  // No replacement exists for a builder selection on the current cluster.
  manual?: boolean;
  // The model has recipes, none of which deploys on the cluster.
  unfit?: boolean;
  loading: boolean;
}

interface CatalogFormContextProps {
  sizeOptions: Global.BaseOption<number>[];
  quantizationOptions: Global.BaseOption<string>[];
  recipeConfig?: CatalogRecipeConfig;
  onRecipeSelect?: (item: RecipeOptionItem) => void;
  // Opens the recipe builder.
  onRecipeConfigChange?: () => void;
  onSizeChange?: (val: number) => void;
  onQuantizationChange?: (val: string) => void;
}

interface FormOuterContextProps {
  sourceList?: Global.BaseOption<string>[];
}

export const FormContext = React.createContext<FormContextProps>(
  {} as FormContextProps
);

/**
 * Catalog form context
 */
export const CatalogFormContext = React.createContext<CatalogFormContextProps>(
  {} as CatalogFormContextProps
);

export const FormOuterContext = React.createContext<FormOuterContextProps>(
  {} as FormOuterContextProps
);

/**
 * Hooks to use the form context
 */

export const useFormContext = () => {
  const context = React.useContext(FormContext);
  if (!context) {
    throw new Error('useFormContext must be used within a FormProvider');
  }
  return context;
};

export const useCatalogFormContext = () => {
  const context = React.useContext(CatalogFormContext);
  if (!context) {
    throw new Error(
      'useCatalogFormContext must be used within a CatalogFormProvider'
    );
  }
  return context;
};

/**
 *
 * Hooks to use the outer form context
 */

export const useFormOuterContext = () => {
  const context = React.useContext(FormOuterContext);
  if (!context) {
    throw new Error(
      'useFormOuterContext must be used within a FormOuterProvider'
    );
  }
  return context;
};
