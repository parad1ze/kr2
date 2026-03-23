import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Modal, Input, Textarea, Select, Alert } from '../components/UI';
import styles from './ProductDetailPage.module.css';

const CATEGORIES = ['Электроника', 'Одежда', 'Обувь', 'Продукты', 'Спорт', 'Дом', 'Другое'];

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const canManage = hasRole('seller', 'admin');
  const canDelete = hasRole('admin');

  useEffect(() => {
    productsApi.getById(id)
      .then((res) => setProduct(res.data))
      .catch(() => setError('Товар не найден'))
      .finally(() => setLoading(false));
  }, [id]);

  const openEdit = () => {
    setForm({ title: product.title, category: product.category, description: product.description, price: product.price, imageUrl: product.imageUrl || '' });
    setFormError('');
    setEditOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const res = await productsApi.update(id, { ...form, price: Number(form.price) });
      setProduct(res.data);
      setEditOpen(false);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Удалить товар?')) return;
    try {
      await productsApi.delete(id);
      navigate('/products');
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка удаления');
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  if (loading) return <div className={styles.loading}>Загрузка...</div>;
  if (error) return (
    <div className={styles.errorState}>
      <Alert type="error">{error}</Alert>
      <Link to="/products"><Button variant="secondary" style={{ marginTop: 16 }}>← К товарам</Button></Link>
    </div>
  );

  return (
    <div className={styles.page}>
      <Link to="/products" className={styles.back}>← Все товары</Link>

      <Card className={styles.card}>
        {product.imageUrl && (
          <div className={styles.productImage}>
            <img src={product.imageUrl} alt={product.title} onError={(e) => e.target.parentElement.style.display='none'} />
          </div>
        )}
        <div className={styles.header}>
          <div>
            <span className={styles.category}>{product.category}</span>
            <h1 className={styles.title}>{product.title}</h1>
          </div>
          <div className={styles.priceBlock}>
            <span className={styles.price}>{Number(product.price).toLocaleString('ru')} ₽</span>
          </div>
        </div>

        <div className={styles.meta}>
          <span className={styles.metaItem}>ID: #{product.id}</span>
        </div>

        <p className={styles.description}>{product.description}</p>

        <div className={styles.actions}>
          {canManage && (
            <Button variant="secondary" onClick={openEdit}>Редактировать</Button>
          )}
          {canDelete && (
            <Button variant="danger" onClick={handleDelete}>Удалить товар</Button>
          )}
        </div>
      </Card>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Редактировать товар">
        {formError && <Alert type="error" style={{ marginBottom: 16 }}>{formError}</Alert>}
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Название" value={form.title || ''} onChange={set('title')} required />
          <Select label="Категория" value={form.category || ''} onChange={set('category')} required>
            <option value="">Выберите категорию</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Textarea label="Описание" value={form.description || ''} onChange={set('description')} required />
          <Input label="Цена (₽)" type="number" min="0" step="0.01" value={form.price || ''} onChange={set('price')} required />
          <Input label="Ссылка на фото" value={form.imageUrl || ''} onChange={set('imageUrl')} placeholder="https://example.com/photo.jpg" />
          {form.imageUrl && (
            <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <img src={form.imageUrl} alt="Превью" style={{ width: '100%', height: 160, objectFit: 'cover', display: 'block' }} onError={(e) => e.target.style.display='none'} />
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8 }}>
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Отмена</Button>
            <Button type="submit" loading={saving}>Сохранить</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
