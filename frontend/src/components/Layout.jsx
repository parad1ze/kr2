import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Layout.module.css';

export default function Layout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleBadgeColor = {
    admin: '#ff5555',
    seller: '#ffaa47',
    user: '#47ff9a',
  };

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoAccent}>◆</span> ShopApp
        </div>

        <nav className={styles.nav}>
          <NavLink
            to="/products"
            className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
          >
            Товары
          </NavLink>

          {hasRole('admin') && (
            <NavLink
              to="/users"
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
            >
              Пользователи
            </NavLink>
          )}
        </nav>

        <div className={styles.userArea}>
          {user && (
            <>
              <NavLink
                to="/profile"
                className={({ isActive }) => `${styles.profileLink} ${isActive ? styles.active : ''}`}
              >
                <span
                  className={styles.roleBadge}
                  style={{ background: roleBadgeColor[user.role] + '22', color: roleBadgeColor[user.role], borderColor: roleBadgeColor[user.role] + '44' }}
                >
                  {user.role}
                </span>
                {user.first_name} {user.last_name}
              </NavLink>
              <button className={styles.logoutBtn} onClick={handleLogout}>
                Выйти
              </button>
            </>
          )}
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
