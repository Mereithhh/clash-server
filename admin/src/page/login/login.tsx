import {
  LoginFormPage,
  ProFormText,
} from '@ant-design/pro-components';
import { login } from '../../utils/api';
import { message } from 'antd';
export default function Login() {
  return <div className='login-page'>
    <LoginFormPage
      style={{
        maxWidth: "1024px"
      }}
      title="订阅规则管理"
      // backgroundImageUrl="https://gw.alipayobjects.com/zos/rmsportal/FfdJeJRQWjEeGTpqgBKj.png"
      onFinish={async (vals) => {
        const { data, status } = await login(vals);
        if (status == "success") {
          localStorage.setItem('token', data);
          window.location.href = '/';
        } else {
          message.error("登录失败");
        }
        return true;
      }}>
      <ProFormText
        name="username"
        label="用户名"
        placeholder="请输入用户名"
        rules={[
          {
            required: true,
            message: '请输入用户名!',
          },
        ]}
      />
      <ProFormText.Password

        name="password"
        label="密码"
        placeholder="请输入密码"
        rules={[
          {
            required: true,
            message: '请输入密码！',
          },
        ]}
      />
    </LoginFormPage>
  </div>
}