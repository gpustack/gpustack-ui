import { Divider } from 'antd';
import React from 'react';
import '../style/separator.less';

const Separator: React.FC<{
  showArrow?: boolean;
  styles?: {
    arrow?: React.CSSProperties;
  };
}> = ({ showArrow = true, styles }) => {
  return (
    <div className="separator">
      <Divider
        orientation="vertical"
        style={{ height: '100%', marginInline: '0px' }}
      ></Divider>
      {showArrow && (
        <span className="shape" style={{ ...styles?.arrow }}></span>
      )}
    </div>
  );
};

export default Separator;
