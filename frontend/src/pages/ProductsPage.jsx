import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Modal, Input, Textarea, Select, Alert } from '../components/UI';
import styles from './ProductsPage.module.css';

const EMPTY_FORM = { title: '', category: '', description: '', price: '', imageUrl: '' };

export default function ProductsPage() {
  const { hasRole } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const canManage = hasRole('seller', 'admin');
  const canDelete = hasRole('admin');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const res = await productsApi.getAll();
      setProducts(res.data);
    } catch (err) {
      setError('Не удалось загрузить товары');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditProduct(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditProduct(product);
    setForm({ title: product.title, category: product.category, description: product.description, price: product.price, imageUrl: product.imageUrl || '' });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editProduct) {
        await productsApi.update(editProduct.id, { ...form, price: Number(form.price) });
      } else {
        await productsApi.create({ ...form, price: Number(form.price) });
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Удалить товар?')) return;
    try {
      await productsApi.delete(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка удаления');
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const CATEGORIES = ['Электроника', 'Одежда', 'Обувь', 'Продукты', 'Спорт', 'Дом', 'Другое'];

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Товары</h1>
          <p className={styles.subtitle}>{products.length} позиций</p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>+ Добавить товар</Button>
        )}
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <div className={styles.loading}>Загрузка...</div>
      ) : products.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>📦</div>
          <p>Товаров пока нет</p>
          {canManage && <Button onClick={openCreate} variant="secondary" size="sm">Добавить первый</Button>}
        </div>
      ) : (
        <div className={styles.grid}>
          {products.map((product) => (
            <Card key={product.id} className={styles.productCard}>
              {product.imageUrl && (
                <div className={styles.cardImage}>
                  <img src={product.imageUrl} alt={product.title} onError={(e) => e.target.parentElement.style.display='none'} />
                </div>
              )}
              <div className={styles.cardTop}>
                <span className={styles.category}>{product.category}</span>
                <span className={styles.price}>{Number(product.price).toLocaleString('ru')} ₽</span>
              </div>
              <h3 className={styles.productTitle}>
                <Link to={`/products/${product.id}`}>{product.title}</Link>
              </h3>
              <p className={styles.description}>{product.description}</p>
              <div className={styles.cardActions}>
                <Link to={`/products/${product.id}`}>
                  <Button variant="ghost" size="sm">Подробнее</Button>
                </Link>
                {canManage && (
                  <Button variant="secondary" size="sm" onClick={() => openEdit(product)}>
                    Изменить
                  </Button>
                )}
                {canDelete && (
                  <Button variant="danger" size="sm" onClick={() => handleDelete(product.id)}>
                    Удалить
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editProduct ? 'Редактировать товар' : 'Новый товар'}>
        {formError && <Alert type="error" style={{ marginBottom: 16 }}>{formError}</Alert>}
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Название" value={form.title} onChange={set('title')} required placeholder="Название товара" />
          <Select label="Категория" value={form.category} onChange={set('category')} required>
            <option value="">Выберите категорию</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Textarea label="Описание" value={form.description} onChange={set('description')} required placeholder="Описание товара..." />
          <Input label="Цена (₽)" type="number" min="0" step="0.01" value={form.price} onChange={set('price')} required placeholder="0" />
          <Input label="Ссылка на фото (необязательно)" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://example.com/photo.jpg" />
          {form.imageUrl && (
            <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <img src={form.imageUrl} alt="Превью" style={{ width: '100%', height: 160, objectFit: 'cover', display: 'block' }} onError={(e) => e.target.style.display='none'} />
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8 }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Отмена</Button>
            <Button type="submit" loading={saving}>{editProduct ? 'Сохранить' : 'Создать'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
