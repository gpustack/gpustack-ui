import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { IconFont, ScrollSpyTabs, useWrapperContext } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import { createStyles } from 'antd-style';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import {
  AUTO_TUNE_DEFAULTS,
  benchmarkValidationGroups,
  DatasetValueMap,
  genBenchmarkName,
  genDatasetSeed,
  normalizeBenchmarkEnv,
  profileAllowsSlo,
  sloTargetsFromFields,
  TargetModeValueMap
} from '../config';
import FormContext from '../config/form-context';
import { DEFAULT_IMAGE_DATASET, IMAGE_DATASET } from '../config/image-dataset';
import { FormData, BenchmarkListItem as ListItem } from '../config/types';
import Basic from './basic';
import DatasetForm from './dataset';

const useStyles = createStyles(({ css }) => ({
  form: css`
    [id^='benchmark_'] {
      scroll-margin-top: 96px;
    }
  `
}));

interface ProviderFormProps {
  ref?: any;
  action: PageActionType;
  currentData?: ListItem; // Used when action is EDIT
  open?: boolean;
  clusterList?: Global.BaseOption<number>[];
  datasetList: Global.BaseOption<number | string>[];
  profilesOptions: Global.BaseOption<string>[];
  onFinish: (values: FormData) => Promise<void>;
  onFinishFailed?: (errorInfo: any) => void;
}

/**
 * Warmup / cooldown / max error rate unit conversion.
 *
 * Every one of these is typed as a whole percent (the fields are labelled "%")
 * while the API column carries guidellm's own scalar, a fraction below 1.
 * Sending the typed number straight through was a footgun for warmup/cooldown,
 * where guidellm reads 1-and-above as an absolute request count: "10" meant to
 * be 10% landed as an absolute 10. Max error rate had the mirror problem — the
 * field was the only one in the form asking for a raw fraction, so it read as
 * inconsistent next to its neighbours.
 *
 * Only the percent range is offered in the form, so the conversion is
 * unambiguous in both directions. A stored value of 1 or more predates warmup /
 * cooldown being a percent — it is an absolute count, and is shown as-is rather
 * than multiplied into a nonsensical 1000%. (Max error rate can't hold such a
 * value: guidellm's constraint rejects anything outside the open interval.)
 *
 * 🔴 Which makes the submit direction NOT a plain inverse. Such a count comes
 * back into the field unconverted, and dividing it on the way out would rewrite
 * a run's meaning behind the user's back — an edit that touched nothing but the
 * name would turn a warmup of 10 REQUESTS into 10% of them. So a legacy count
 * survives for exactly as long as the field still holds it: `isLegacyCount`
 * below is what the submit path asks before converting, and typing in the field
 * is the statement in percent that the label has been promising all along.
 */
const isLegacyCount = (v?: number | null): v is number =>
  v !== undefined && v !== null && v >= 1;

const percentToFraction = (v?: number | null): number | undefined | null =>
  v === undefined || v === null ? v : v / 100;

const fractionToPercent = (v?: number | null): number | undefined | null =>
  v === undefined || v === null || v >= 1 ? v : Math.round(v * 1000) / 10;

const DEFAULT_GROUP_KEYS = ['dataset', 'slo', 'load', 'execution'];

const hasEnvVars = (env?: Record<string, string> | null) =>
  Boolean(normalizeBenchmarkEnv(env));

interface BenchmarkTabsHostHandle {
  setSelectedTarget: (target: string) => void;
}

interface BenchmarkTabsHostProps {
  showSLO: boolean;
  segmentOptions: {
    value: string;
    label: string;
    icon?: React.ReactNode;
    field: string;
  }[];
  activeKey: string[];
  setActiveKey: (keys: string[]) => void;
  getScrollElementScrollableHeight?: () => {
    scrollHeight: number;
    scrollTop: number;
  };
  onTabClick: () => void;
  children: React.ReactNode;
}

// Keep selectedTarget state isolated from ProviderForm so scroll-sync tab
// highlights only re-render the sticky tab bar, not the entire form subtree.
const BenchmarkTabsHost = forwardRef<
  BenchmarkTabsHostHandle,
  BenchmarkTabsHostProps
>(
  (
    {
      showSLO,
      segmentOptions,
      activeKey,
      setActiveKey,
      getScrollElementScrollableHeight,
      onTabClick,
      children
    },
    ref
  ) => {
    const [selectedTarget, setSelectedTarget] = useState('name');
    const visibleTarget =
      !showSLO && selectedTarget === 'slo' ? 'dataset' : selectedTarget;
    if (visibleTarget !== selectedTarget) {
      setSelectedTarget(visibleTarget);
    }

    useImperativeHandle(
      ref,
      () => ({
        setSelectedTarget
      }),
      [setSelectedTarget]
    );

    const handleTargetChange = (target: string) => {
      onTabClick();
      setSelectedTarget(target);
    };

    // Older core-ui releases ignore these optional props and keep their existing
    // navigation behavior until controlled tabs are available in a published build.
    const controlledTabsProps = {
      value: visibleTarget,
      onChange: handleTargetChange,
      onScrollChange: setSelectedTarget
    };

    return (
      <ScrollSpyTabs
        {...controlledTabsProps}
        defaultTarget="name"
        segmentOptions={segmentOptions}
        activeKey={activeKey}
        setActiveKey={setActiveKey}
        segmentedTop={{ top: 0, offsetTop: 96 }}
        getScrollElementScrollableHeight={getScrollElementScrollableHeight}
      >
        {children}
      </ScrollSpyTabs>
    );
  }
);

const ProviderForm: React.FC<ProviderFormProps> = forwardRef((props, ref) => {
  const {
    action,
    currentData,
    onFinish,
    onFinishFailed,
    open,
    clusterList,
    profilesOptions,
    datasetList
  } = props;
  const intl = useIntl();
  const { styles } = useStyles();
  const [form] = Form.useForm();
  const profile = Form.useWatch('profile', form);
  const { getScrollElementScrollableHeight } = useWrapperContext();
  const [activeKey, setActiveKey] = useState<string[]>(['name']);
  const tabsHostRef = useRef<BenchmarkTabsHostHandle>(null);
  const [groupKeys, setGroupKeys] = useState<string[]>(() =>
    hasEnvVars(currentData?.env)
      ? [...DEFAULT_GROUP_KEYS, 'advanced']
      : DEFAULT_GROUP_KEYS
  );
  const errorScrollTimer = useRef<ReturnType<typeof setTimeout>>();
  // What warmup / cooldown held when this form was seeded, for the two of them
  // that came in as absolute counts (see `isLegacyCount`). A ref, not state:
  // nothing renders from it, and it must not re-seed a form the user is typing
  // into.
  const seededCounts = useRef<{ warmup?: number; cooldown?: number }>({});

  // The nav jumps to each real section instead of a single "Configuration": Basic
  // + Workload / SLO / Load / Stop Conditions. Each `field` matches the section
  // header's data-field anchor (see random-settings).
  //
  // SLO is shown per TARGET, not per axis: it is available on both load axes and
  // hidden only for a preset whose answer IS the throughput peak (see
  // profileAllowsSlo). Must stay in sync with random-settings' own gate, or the nav
  // grows an anchor that scrolls to nothing.
  const showSLO = profileAllowsSlo(profile, profilesOptions as any[]);
  const segmentOptions = [
    {
      value: 'name',
      label: intl.formatMessage({ id: 'common.title.basicInfo' }),
      icon: <IconFont type="icon-basic" />,
      field: 'name'
    },
    {
      value: 'dataset',
      label: intl.formatMessage({ id: 'benchmark.form.group.dataset' }),
      icon: <IconFont type="icon-database" />,
      field: 'dataset'
    },
    ...(showSLO
      ? [
          {
            value: 'slo',
            label: intl.formatMessage({ id: 'benchmark.form.group.slo' }),
            icon: <IconFont type="icon-track" />,
            field: 'slo'
          }
        ]
      : []),
    {
      value: 'load',
      label: intl.formatMessage({ id: 'benchmark.form.group.load' }),
      icon: <IconFont type="icon-speed" />,
      field: 'load'
    },
    {
      value: 'execution',
      label: intl.formatMessage({ id: 'benchmark.form.group.execution' }),
      icon: <IconFont type="icon-rule_settings" />,
      field: 'execution'
    },
    {
      value: 'advanced',
      label: intl.formatMessage({ id: 'benchmark.form.group.advanced' }),
      icon: <IconFont type="icon-advance" />,
      field: 'advanced'
    }
  ];

  const handleGroupChange = (keys: string | string[]) => {
    setGroupKeys(Array.isArray(keys) ? keys : [keys]);
  };

  const cancelErrorScroll = () => clearTimeout(errorScrollTimer.current);
  useEffect(() => cancelErrorScroll, [open]);

  const handleFinishFailed = (errorInfo: any) => {
    onFinishFailed?.(errorInfo);
    cancelErrorScroll();
    if (open === false || !errorInfo.errorFields?.length) return;
    const names = errorInfo.errorFields.map(
      ({ name }: { name: (string | number)[] }) => String(name[0])
    );
    const sections = Object.entries(benchmarkValidationGroups);
    const invalidGroups = sections
      .filter(([, fields]) => fields.some((field) => names.includes(field)))
      .map(([key]) => key);
    const target =
      names[0] === 'profile'
        ? 'dataset'
        : sections.find(([, fields]) => fields.includes(names[0]))?.[0] ||
          'name';

    const expanded = invalidGroups.some((key) => !groupKeys.includes(key));
    setGroupKeys((previous) => [...new Set([...previous, ...invalidGroups])]);
    tabsHostRef.current?.setSelectedTarget(target);
    // scrollToFirstError runs before collapsed fields finish revealing. Use
    // the same antd scrolling method after the panel's expansion animation.
    errorScrollTimer.current = setTimeout(
      () => {
        form.scrollToField(errorInfo.errorFields[0].name, {
          behavior: 'smooth',
          block: 'start'
        });
      },
      expanded ? 300 : 0
    );
  };

  // Auto default name = {model}-{profile}-{time}-{rand}. We only overwrite it
  // while the user hasn't customized it — tracked by comparing the current name
  // to the last value we generated (no extra input listeners needed).
  const lastAutoNameRef = useRef<string>('');
  const applyAutoName = () => {
    const cur = form.getFieldValue('name');
    if (cur && cur !== lastAutoNameRef.current) {
      return; // user typed their own name — leave it alone
    }
    const name = genBenchmarkName(
      form.getFieldValue('model_name'),
      form.getFieldValue('profile')
    );
    form.setFieldValue('name', name);
    lastAutoNameRef.current = name;
  };

  useImperativeHandle(ref, () => ({
    submit: () => {
      form.submit();
    },
    resetFields: () => {
      form.resetFields();
      setGroupKeys(DEFAULT_GROUP_KEYS);
    }
  }));

  // EDIT and CLONE both pre-fill from currentData. EDIT keeps the source name;
  // CLONE (action CREATE) arrives with a freshly generated name and stays
  // editable. A plain CREATE has no currentData and uses initialValues.
  useEffect(() => {
    if (!currentData) {
      // Plain create: seed an auto default name (refreshes on model/profile
      // change until the user types their own).
      lastAutoNameRef.current = '';
      if (action === PageAction.CREATE && open) {
        setGroupKeys(DEFAULT_GROUP_KEYS);
        applyAutoName();
        // Roll the seed per opening, not per mount: the drawer instance is
        // reused, and two benchmarks created back to back must not send the
        // same prompts (the second would just replay the first's prefix cache).
        form.setFieldsValue({
          dataset_seed: genDatasetSeed(),
          dataset_seed_random: true,
          dataset_seed_increment: true,
          dataset_image: null
        });
        // Replace `env` directly rather than via setFieldsValue, which deep-merges
        // plain objects and would retain keys from a previously opened drawer.
        form.setFieldValue('env', {});
      }
      return;
    }
    if (open !== false) {
      setGroupKeys(
        hasEnvVars(currentData.env)
          ? [...DEFAULT_GROUP_KEYS, 'advanced']
          : DEFAULT_GROUP_KEYS
      );
    }
    // Defensive normalization of the dataset TYPE selector. `dataset_name` must
    // be one of the known dataset types; older unknown values fall back to Random.
    const validTypes = Object.values(DatasetValueMap);
    const datasetName = validTypes.includes(currentData.dataset_name)
      ? currentData.dataset_name
      : DatasetValueMap.Random;
    seededCounts.current = {
      ...(isLegacyCount(currentData.warmup)
        ? { warmup: currentData.warmup }
        : {}),
      ...(isLegacyCount(currentData.cooldown)
        ? { cooldown: currentData.cooldown }
        : {})
    };
    const { env: currentEnv, ...restData } = currentData;
    form.setFieldsValue({
      ...restData,
      // Before Auto Tune existed an absent flag meant a manual/single run.
      // Do not inherit the plain-create default when cloning those records.
      auto_tune: currentData.auto_tune ?? false,
      dataset_name: datasetName,
      dataset_image:
        datasetName === IMAGE_DATASET
          ? { ...DEFAULT_IMAGE_DATASET, ...currentData.dataset_image }
          : null,
      dataset_seed_random: currentData.dataset_seed_random ?? true,
      dataset_seed_increment: currentData.dataset_seed_increment ?? true,
      dataset_input_tokens:
        datasetName === DatasetValueMap.ShareGPT
          ? null
          : currentData.dataset_input_tokens,
      sharegpt_filter_enabled:
        datasetName === DatasetValueMap.ShareGPT &&
        [
          currentData.dataset_input_min,
          currentData.dataset_input_max,
          currentData.dataset_output_tokens
        ].some((value) => value != null),
      // Stored as a fraction, shown as a whole percent (see the onFinish note).
      warmup: fractionToPercent(currentData.warmup),
      cooldown: fractionToPercent(currentData.cooldown),
      max_error_rate: fractionToPercent(currentData.max_error_rate),
      // Editable view of the 9 flat slo_*_ms thresholds (see config/index.ts).
      slo_targets: sloTargetsFromFields(currentData),
      target_mode: currentData.target_mode || TargetModeValueMap.Instance,
      // The API stores the measured route in the snapshot, not on the row.
      route_name:
        currentData.target_mode === TargetModeValueMap.Route
          ? (currentData.snapshot?.route_name ?? currentData.route_name)
          : undefined,
      model_instance:
        currentData.target_mode === TargetModeValueMap.Route
          ? undefined
          : currentData.model_instance_name
            ? [currentData.model_name, currentData.model_instance_name]
            : [currentData.model_name],
      // A clone of a random-seeded benchmark re-rolls: running the same config
      // twice is exactly the case that must not reuse the first run's prompts.
      // A seed the user pinned is carried over — that clone wants to reproduce.
      ...(action === PageAction.CREATE &&
      currentData.dataset_seed_random !== false
        ? {
            dataset_seed: genDatasetSeed(),
            dataset_seed_random: true,
            dataset_seed_increment: true
          }
        : {})
    });
    // Replace `env` via setFieldValue rather than setFieldsValue (which deep-merges
    // plain objects and would carry stale keys across reused drawer openings).
    form.setFieldValue('env', currentEnv ? { ...currentEnv } : {});
    // Treat a clone's generated name as "auto" so switching profile/model still
    // refreshes it; an edit's existing name is left as user-owned.
    lastAutoNameRef.current =
      action === PageAction.CREATE ? currentData.name : '';
  }, [form, currentData, action, open]);

  // Plain CREATE: once the profiles config is fetched from the backend, seed the
  // auto-tune budget fields from the DEFAULT preset (source of truth), preferring
  // the preset value and falling back to the UI default. This keeps the effective
  // values visible/editable instead of silently applied at runtime. Clone/edit
  // use `currentData`, so they are skipped.
  const budgetSeededRef = useRef(false);
  useEffect(() => {
    if (!open) {
      budgetSeededRef.current = false;
      return;
    }
    if (currentData || action !== PageAction.CREATE) return;
    if (budgetSeededRef.current || !(profilesOptions as any[])?.length) return;
    const profile = form.getFieldValue('profile');
    const cfg =
      (profilesOptions as any[]).find((o) => o.value === profile)?.config || {};
    form.setFieldsValue({
      lower_bound: cfg.lower_bound ?? AUTO_TUNE_DEFAULTS.lower_bound,
      upper_bound: cfg.upper_bound ?? AUTO_TUNE_DEFAULTS.upper_bound,
      max_points: cfg.max_points ?? AUTO_TUNE_DEFAULTS.max_points,
      max_total_seconds:
        cfg.max_total_seconds ?? AUTO_TUNE_DEFAULTS.max_total_seconds
    });
    budgetSeededRef.current = true;
  }, [open, action, currentData, profilesOptions, form]);

  return (
    <BenchmarkTabsHost
      ref={tabsHostRef}
      showSLO={showSLO}
      segmentOptions={segmentOptions}
      activeKey={activeKey}
      setActiveKey={setActiveKey}
      getScrollElementScrollableHeight={getScrollElementScrollableHeight}
      onTabClick={cancelErrorScroll}
    >
      <FormContext.Provider
        value={{
          action,
          open,
          clusterList: clusterList,
          profilesOptions: profilesOptions,
          datasetList: datasetList,
          currentData,
          applyAutoName,
          groupKeys,
          onGroupChange: handleGroupChange
        }}
      >
        <Form
          form={form}
          className={styles.form}
          // Namespaces the auto-generated control ids ("benchmark_profile"
          // instead of "profile"). The list page's filter panel is a second form
          // on the same page with overlapping field names (profile / load_type /
          // model_name), so without this both render id="profile": label/for
          // associations break, screen readers land on the wrong control, and any
          // id selector silently picks whichever came first in the DOM.
          name="benchmark"
          // Warmup / cooldown / max error rate are entered as whole percents
          // (the fields are labelled "%") but the API columns hold guidellm's
          // own scalar convention, where a value below 1 is a FRACTION. Convert
          // at the boundary so neither side has to know about the other's unit;
          // see `percentToFraction`. A warmup / cooldown the form was seeded
          // with as an absolute COUNT and that still holds that same number is
          // sent back as it came, so an edit elsewhere in the form cannot
          // rewrite what the run measures.
          onFinish={({ dataset_image, ...values }: FormData) =>
            onFinish({
              ...values,
              ...(values.dataset_name === IMAGE_DATASET
                ? { dataset_image }
                : {}),
              warmup:
                values.warmup === seededCounts.current.warmup
                  ? values.warmup
                  : percentToFraction(values.warmup),
              cooldown:
                values.cooldown === seededCounts.current.cooldown
                  ? values.cooldown
                  : percentToFraction(values.cooldown),
              max_error_rate: percentToFraction(values.max_error_rate)
            })
          }
          onFinishFailed={handleFinishFailed}
          scrollToFirstError={false}
          initialValues={{
            // Default to the Max Throughput preset: adaptive auto-tune on the
            // rate axis (ramps request rate to the throughput peak).
            dataset_name: 'Random',
            sharegpt_filter_enabled: false,
            dataset_input_tokens: 1024,
            dataset_output_tokens: 128,
            profile: 'Max Throughput',
            // An engine measurement, which is what every run was before the
            // choice existed. `route` is opt-in because it puts the server's
            // proxy in the path.
            target_mode: TargetModeValueMap.Instance,
            load_type: 'fixed_rate',
            auto_tune: true,
            lower_bound: AUTO_TUNE_DEFAULTS.lower_bound,
            upper_bound: AUTO_TUNE_DEFAULTS.upper_bound,
            max_points: AUTO_TUNE_DEFAULTS.max_points,
            max_total_seconds: AUTO_TUNE_DEFAULTS.max_total_seconds,
            request_rate: -1,
            stages: [],
            total_requests: null,
            max_seconds: null,
            prefix_buckets: [],
            turns: null,
            warmup: null,
            cooldown: null,
            max_errors: null,
            max_error_rate: null,
            stop_on_saturation: false,
            env: {},
            // Filled with a fresh value when the drawer opens (see above); the
            // server generates one too if a client ever submits without it.
            dataset_seed: null,
            dataset_seed_random: true,
            dataset_seed_increment: true
          }}
        >
          <Basic />
          {/* Configuration is the section (labeled by the top segment nav); its
              fields — Profile + Dataset/SLO/Load/… groups — render directly, with
              no redundant outer "Configuration" collapse wrapping them. */}
          <DatasetForm />
        </Form>
      </FormContext.Provider>
    </BenchmarkTabsHost>
  );
});

export default ProviderForm;
