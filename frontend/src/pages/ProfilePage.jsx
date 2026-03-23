import { useAuth } from '../context/AuthContext';
import { Card, Badge } from '../components/UI';
import styles from './ProfilePage.module.css';

export default function ProfilePage() {
  const { user } = useAuth();

  if (!user) return null;

  const fields = [
    { label: 'ID', value: `#${user.id}` },
    { label: 'Имя', value: user.first_name },
    { label: 'Фамилия', value: user.last_name },
    { label: 'Email', value: user.email },
  ];

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Профиль</h1>

      <Card className={styles.card}>
        <div className={styles.avatarBlock}>
          <div className={styles.avatar}>
            {user.first_name[0]}{user.last_name[0]}
          </div>
          <div>
            <div className={styles.fullName}>{user.first_name} {user.last_name}</div>
            <div className={styles.emailLine}>{user.email}</div>
            <Badge role={user.role} />
          </div>
        </div>

        <div className={styles.divider} />

        <div className={styles.fields}>
          {fields.map(({ label, value }) => (
            <div key={label} className={styles.field}>
              <span className={styles.fieldLabel}>{label}</span>
              <span className={styles.fieldValue}>{value}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className={styles.roleCard}>
        <h3 className={styles.roleTitle}>Права доступа</h3>
        <div className={styles.permissions}>
          {user.role === 'user' && (
            <>
              <div className={styles.perm + ' ' + styles.permOn}>✓ Просмотр товаров</div>
              <div className={styles.perm + ' ' + styles.permOff}>✗ Создание товаров</div>
              <div className={styles.perm + ' ' + styles.permOff}>✗ Управление пользователями</div>
            </>
          )}
          {user.role === 'seller' && (
            <>
              <div className={styles.perm + ' ' + styles.permOn}>✓ Просмотр товаров</div>
              <div className={styles.perm + ' ' + styles.permOn}>✓ Создание и редактирование товаров</div>
              <div className={styles.perm + ' ' + styles.permOff}>✗ Управление пользователями</div>
            </>
          )}
          {user.role === 'admin' && (
            <>
              <div className={styles.perm + ' ' + styles.permOn}>✓ Просмотр товаров</div>
              <div className={styles.perm + ' ' + styles.permOn}>✓ Создание, редактирование и удаление товаров</div>
              <div className={styles.perm + ' ' + styles.permOn}>✓ Управление пользователями</div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
