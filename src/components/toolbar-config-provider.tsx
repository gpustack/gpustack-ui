import { ConfigProvider } from 'antd';
import React from 'react';

const TOOLBAR_THEME = {
  token: {
    controlHeightLG: 36
  }
};

/**
 * Tightens toolbar controls from global 40px (`controlHeightLG`) to 36px
 * without affecting 54px core-ui form inputs or 40px modal footer actions.
 */
const ToolbarConfigProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => <ConfigProvider theme={TOOLBAR_THEME}>{children}</ConfigProvider>;

export default ToolbarConfigProvider;
