import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Select, Alert } from '../components/UI';
import styles from './AuthPage.module.css';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '', first_name: '', last_name: '', password: '', role: 'user'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <span className={styles.logoAccent}>◆</span> ShopApp
        </div>
        <h1 className={styles.title}>Регистрация</h1>

        {error && <Alert type="error">{error}</Alert>}

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.row}>
            <Input label="Имя" placeholder="Иван" value={form.first_name} onChange={set('first_name')} required />
            <Input label="Фамилия" placeholder="Иванов" value={form.last_name} onChange={set('last_name')} required />
          </div>
          <Input label="Email" type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
          <Input label="Пароль" type="password" placeholder="••••••••" value={form.password} onChange={set('password')} required />
          <Select label="Роль" value={form.role} onChange={set('role')}>
            <option value="user">Пользователь</option>
            <option value="seller">Продавец</option>
            <option value="admin">Администратор</option>
          </Select>
          <Button type="submit" size="lg" loading={loading} style={{ width: '100%' }}>
            Создать аккаунт
          </Button>
        </form>

        <p className={styles.footer}>
          Уже есть аккаунт? <Link to="/login" className={styles.link}>Войти</Link>
        </p>
      </div>
    </div>
  );
}
