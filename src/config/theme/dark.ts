import { COLOR_PRIMARY, FONT_FAMILY, FONT_FAMILY_CODE } from './constants';

export default {
  'root-entry-name': 'variable',
  hashed: false,
  components: {
    // Keep in step with light.ts — see the note there on why the modal radius
    // is set here rather than left to the global borderRadiusLG.
    Modal: {
      borderRadiusLG: 12
    },
    // Keep in step with light.ts — Segmented sits one step up the radius scale.
    Segmented: {
      borderRadiusLG: 8,
      borderRadius: 6,
      borderRadiusSM: 4,
      borderRadiusXS: 3
    },
    Input: {
      inputFontSize: 14,
      inputFontSizeLG: 14
    },
    InputNumber: {
      handleWidth: 32
    },
    Tag: {
      defaultBg: '#272727'
    },
    Steps: {
      descriptionMaxWidth: 200,
      iconSizeSM: 20
    },
    Table: {
      headerBorderRadius: 6,
      cellPaddingInline: 12,
      cellPaddingBlock: 12,
      cellFontSize: 14,
      rowSelectedHoverBg: '#272727',
      rowHoverBg: '#272727',
      rowSelectedBg: 'transparent',
      headerSortActiveBg: 'transparent',
      headerSortHoverBg: 'transparent',
      bodySortBg: 'transparent',
      headerSplitColor: 'rgba(255, 255, 255, 0.12)',
      headerBg: 'none'
    },
    Button: {
      contentFontSizeLG: 14,
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none'
    },
    Tabs: {
      titleFontSizeLG: 14
    },
    DatePicker: {
      fontSizeLG: 14
    },
    Alert: {
      withDescriptionPadding: '12px 16px',
      withDescriptionIconSize: 18
    },
    Menu: {
      iconSize: 16,
      iconMarginInlineEnd: 12,
      itemBorderRadius: 4,
      itemHeight: 32,
      itemSelectedColor: COLOR_PRIMARY,
      darkItemSelectedBg: '#141414',
      darkItemHoverBg: 'rgba(255, 255, 255, 0.03)',
      groupTitleColor: 'rgba(255, 255, 255, 0.88)',
      itemHoverColor: 'rgba(255, 255, 255, 0.88)',
      itemColor: 'rgba(255, 255, 255, 0.65)',
      itemHoverBg: 'rgba(255, 255, 255, 0.06)',
      itemActiveBg: 'rgba(255, 255, 255, 0.08)',
      menuItemSelectedBg: '#292929'
    },
    Progress: {
      lineBorderRadius: 4
    },
    Dropdown: {
      controlItemBgActive: '#333',
      controlItemBgActiveHover: '#333'
    },
    Select: {
      optionSelectedBg: '#333',
      fontSizeLG: 14
    },
    Message: {
      contentPadding: '12px 16px'
    },
    Tooltip: {
      // colorBgSpotlight: '#333'
    },
    Cascader: {
      dropdownHeight: 240,
      optionSelectedFontWeight: 400
    },
    Slider: {
      handleSize: 8,
      handleSizeHover: 8,
      railSize: 4,
      handleActiveOutlineColor: '#646464', // disable default outline
      handleActiveColor: '#656565', // same as the rail color
      handleColor: '#474747', // same as the rail color
      trackBg: 'rgba(255,255,255,.15)',
      trackHoverBg: '#646464',
      dotActiveBorderColor: 'rgba(255,255,255,0.25)',
      dotBorderColor: 'rgba(255,255,255,0.25)'
    },
    Descriptions: {
      itemPaddingBottom: 8
    }
  },
  token: {
    darkMode: true,
    fontFamily: FONT_FAMILY,
    fontFamilyCode: FONT_FAMILY_CODE,
    colorText: '#ccc',
    colorPrimary: COLOR_PRIMARY,
    // Raised lightness for link / text-button readability in dark mode:
    // #4ca3ff clears 5.8:1 on #1e1e1e containers and 5.05:1 on #292929 overlays.
    colorPrimaryText: '#4ca3ff',
    colorPrimaryTextHover: '#73b7ff',
    colorLink: '#4ca3ff',
    colorLinkHover: '#73b7ff',
    colorLinkActive: '#3b8fe8',
    colorSuccess: '#48A77E',
    // Translucent alpha borders preserve crisp, uniform separation across all
    // dark surface depths (#141414 layout, #1e1e1e container, #292929 elevated).
    colorBorder: 'rgba(255, 255, 255, 0.14)',
    colorBorderSecondary: 'rgba(255, 255, 255, 0.08)',
    colorSplit: 'rgba(255, 255, 255, 0.08)',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.48), 0 2px 8px rgba(0, 0, 0, 0.36)',
    boxShadowSecondary:
      '0 6px 20px rgba(0, 0, 0, 0.45), 0 2px 6px rgba(0, 0, 0, 0.32)',
    borderRadiusOuter: 6,
    borderRadiusLG: 6,
    borderRadius: 4,
    borderRadiusSM: 3,
    borderRadiusXS: 2,
    fontSize: 14,
    motion: true,
    // `colorFill: '#0A0A0A'` was here alongside `colorBgBase` and is gone.
    // It is antd's FIRST-LEVEL FILL — "the darkest fill color… currently only
    // used in the hover effect of Slider", and in this app also the scrollbar
    // thumb's hover. Setting it to the same value as the base background made
    // both invisible in the dark theme. antd's own dark derivation is
    // `rgba(255,255,255,0.18)`, i.e. a LIGHT overlay, which is what a fill on a
    // dark canvas has to be.
    colorBgBase: '#0A0A0A',
    // Matches `--color-bg-page` in the dark block of `global.less`.
    colorBgLayout: '#141414',
    menuItemSelectedBg: '#292929'
  }
};
