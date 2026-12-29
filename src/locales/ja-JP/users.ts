export default {
  'users.title': 'ユーザー',
  'users.button.create': 'ユーザーを追加',
  'users.form.edit': 'ユーザーを編集',
  'users.form.create': 'ユーザーを追加',
  'users.table.username': 'ユーザー名',
  'users.table.role': '役割',
  'users.table.status': 'ステータス',
  'users.status.active': 'アクティブ',
  'users.status.inactive': '非アクティブ',
  'users.form.active': 'アクティブアカウント',
  'users.form.active.description':
    'このユーザーアカウントを有効または無効にする',
  'users.form.fullname': 'フルネーム',
  'users.form.source': 'ソース',
  'users.form.source.local': 'ローカル',
  'users.form.source.tip.switchToLocal':
    'ローカルに切り替えるには新しいパスワードが必要です。以後、ユーザーは標準のログインフォームからサインインします。',
  'users.form.source.tip.switchToExternal':
    '外部ソースに切り替えるとユーザーのローカルパスワードが削除され、設定済みの ID プロバイダーからサインインするようになります。',
  'users.table.user': 'ユーザー',
  'users.form.admin': '管理者',
  'users.form.user': '一般ユーザー',
  'users.form.newpassword': '新しいパスワード',
  'users.form.currentpassword': '現在のパスワード',
  'users.form.updatepassword': 'パスワードを変更',
  'users.form.rule.password':
    '大文字と小文字、数字、特殊文字(!@#$%^&*_+.)を含む6〜64文字で、スペースは使用できません。',
  'users.password.uppcase': '少なくとも1つの大文字を含む',
  'users.password.lowercase': '少なくとも1つの小文字を含む',
  'users.password.number': '少なくとも1つの数字を含む',
  'users.password.special': '少なくとも1つの特殊文字を含む',
  'users.password.length': '6〜64文字の長さ',
  'users.password.modify.title': 'パスワードを変更',
  'users.password.modify.description':
    'アカウントのセキュリティのため、初期パスワードを変更してください。',
  'users.password.modify.tips':
    'パスワードを定期的に更新すると、アカウントの安全を保てます。',
  'users.password.confirm': '新しいパスワードを確認',
  'users.password.confirm.empty': '新しいパスワードを確認してください。',
  'users.password.confirm.error': '入力された2つのパスワードが一致しません。',
  'users.login.title': 'ログイン',
  'users.version.islatest': 'GPUStack {version} は最新バージョンです',
  'users.version.update': 'GPUStack {version} が利用可能です',
  'users.settings.title': 'ユーザー設定',
  'users.status.activate': 'アカウントを有効化',
  'users.status.deactivate': 'アカウントを無効化',
  'users.status.inactiveAccount': '無効なアカウント',
  'users.login.getInitialPassword':
    'GPUStack Server で次のコマンドを実行し、管理者の初期パスワードを取得してください。',
  'users.login.dockerContainerHint':
    'クイックスタートの場合は gpustack-server を gpustack に置き換えてください。別の名前を指定した場合は、docker ps でサーバーのコンテナ名または ID を確認してください。',
  'requestPriority.policy.decrease_only': '引き下げのみ',
  'requestPriority.policy.ceiling': '上限内で選択',
  'requestPriority.policy.fixed': '固定',
  'users.table.requestPriority': '優先度クラス',
  'users.table.requestPriority.tips':
    'ユーザーのリクエストがどのクラスでスケジュールされるか、およびそのユーザーの API キーがどの範囲で自分で選べるかを示すポリシーです。',
  'users.form.requestPriority': '優先度クラス',
  'users.form.requestPriority.description':
    'ユーザーのリクエストがこのクラスでスケジュールされます。値が大きいほど緊急です。新規ユーザーには既定のクラスが与えられます。',
  'users.form.requestPriorityPolicy': 'API キーのポリシー',
  'users.form.requestPriorityPolicy.description':
    '引き下げのみ：キーはユーザーのクラスから始まり、引き下げられます。上限内で選択：キーは baseline から始まり、ユーザーのクラスまで引き上げられます。固定：キーは常にユーザーのクラスで実行されます。'
};
