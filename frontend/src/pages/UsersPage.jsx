import { useState, useEffect } from 'react';
import { usersApi } from '../api';
import { Button, Card, Modal, Input, Select, Alert, Badge } from '../components/UI';
import styles from './UsersPage.module.css';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await usersApi.getAll();
      setUsers(res.data);
    } catch (err) {
      setError('Не удалось загрузить пользователей');
    } finally {
      setLoading(false);
    }
  };

  const openEdit = (user) => {
    setEditUser(user);
    setForm({ email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role });
    setFormError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const res = await usersApi.update(editUser.id, form);
      setUsers((prev) => prev.map((u) => u.id === editUser.id ? res.data : u));
      setEditUser(null);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleBlock = async (user) => {
    if (!confirm(`Заблокировать пользователя ${user.first_name} ${user.last_name}?`)) return;
    try {
      await usersApi.block(user.id);
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, isBlocked: true } : u));
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка блокировки');
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Пользователи</h1>
          <p className={styles.subtitle}>{users.length} аккаунтов</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <div className={styles.loading}>Загрузка...</div>
      ) : (
        <Card>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Имя</th>
                <th>Email</th>
                <th>Роль</th>
                <th>Статус</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className={user.isBlocked ? styles.blocked : ''}>
                  <td className={styles.idCell}>#{user.id}</td>
                  <td>
                    <div className={styles.nameCell}>
                      <span className={styles.avatar}>
                        {user.first_name[0]}{user.last_name[0]}
                      </span>
                      <span>{user.first_name} {user.last_name}</span>
                    </div>
                  </td>
                  <td className={styles.emailCell}>{user.email}</td>
                  <td><Badge role={user.role} /></td>
                  <td>
                    {user.isBlocked ? (
                      <span className={styles.blockedBadge}>Заблокирован</span>
                    ) : (
                      <span className={styles.activeBadge}>Активен</span>
                    )}
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(user)}>
                        Изменить
                      </Button>
                      {!user.isBlocked && (
                        <Button variant="danger" size="sm" onClick={() => handleBlock(user)}>
                          Блок
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!editUser} onClose={() => setEditUser(null)} title="Редактировать пользователя">
        {formError && <Alert type="error" style={{ marginBottom: 16 }}>{formError}</Alert>}
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Input label="Имя" value={form.first_name || ''} onChange={set('first_name')} required />
            <Input label="Фамилия" value={form.last_name || ''} onChange={set('last_name')} required />
          </div>
          <Input label="Email" type="email" value={form.email || ''} onChange={set('email')} required />
          <Select label="Роль" value={form.role || 'user'} onChange={set('role')}>
            <option value="user">Пользователь</option>
            <option value="seller">Продавец</option>
            <option value="admin">Администратор</option>
          </Select>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8 }}>
            <Button type="button" variant="secondary" onClick={() => setEditUser(null)}>Отмена</Button>
            <Button type="submit" loading={saving}>Сохранить</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
