import { GithubOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Modal, Typography } from 'antd';
import { useState } from 'react';

const issueTemplate =
  'https://github.com/gpustack/gpustack/issues/new?template=6_recipe.yml';

export default function ContributeRecipe() {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const t = (key: string) =>
    intl.formatMessage({ id: 'models.recipe.contribute.' + key });

  return (
    <>
      <Button onClick={() => setOpen(true)}>{t('action')}</Button>
      <Modal
        open={open}
        title={t('title')}
        onCancel={close}
        onOk={close}
        okText={t('create')}
        okButtonProps={{
          icon: <GithubOutlined />,
          href: issueTemplate,
          target: '_blank',
          rel: 'noopener noreferrer'
        }}
      >
        <ol style={{ paddingInlineStart: '1.5em', listStyle: 'decimal' }}>
          <li>{t('export')}</li>
          <li>{t('review')}</li>
          <li>{t('paste')}</li>
        </ol>
        <Typography.Text type="secondary">{t('notice')}</Typography.Text>
      </Modal>
    </>
  );
}
