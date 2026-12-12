-- ============================================================
-- Supabase migration: catalog seed
-- Adds 10 realistic product cards per category with image URL,
-- price, brand, stock and description.
-- Idempotent and compatible with older product schemas.
-- ============================================================

alter table public.products
  add column if not exists brand text not null default 'Dodo';

alter table public.products
  add column if not exists image_url text not null default '';

alter table public.products
  add column if not exists stock int not null default 100 check (stock >= 0);

alter table public.products
  add column if not exists rating numeric(3,2) not null default 4.5 check (rating between 0 and 5);

alter table public.products
  add column if not exists badge text check (badge in ('хит','новинка','обновили','выгодно'));

alter table public.products
  add column if not exists is_active boolean not null default true;

create unique index if not exists products_name_category_unique
  on public.products (name, category);

insert into public.products (
  name,
  description,
  price,
  category,
  brand,
  image_url,
  stock,
  rating,
  badge,
  is_active
)
values
  ('Маргарита', 'Томатный соус, моцарелла, свежий базилик', 89000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 48, 4.7, 'хит', true),
  ('Пепперони', 'Острая пепперони, моцарелла, томатный соус', 99000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1548365328-9f547fb9587a?auto=format&fit=crop&w=900&q=80', 42, 4.9, 'хит', true),
  ('Четыре сыра', 'Моцарелла, пармезан, чеддер, дор-блю', 109000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&w=900&q=80', 36, 4.8, 'новинка', true),
  ('Гавайская', 'Курица, ананас, моцарелла, томатный соус', 95000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=900&q=80', 31, 4.5, 'выгодно', true),
  ('Додо Микс', 'Сочетание трёх популярных вкусов в одной пицце', 119000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80', 27, 4.6, 'новинка', true),
  ('Мясная', 'Бекон, пепперони, курица, сыр, томатный соус', 114000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1552539618-7eec9b4d1796?auto=format&fit=crop&w=900&q=80', 33, 4.7, 'хит', true),
  ('Вегетарианская', 'Овощи, томаты, маслины, сыр, зелень', 93000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=900&q=80', 44, 4.4, NULL, true),
  ('Баварская', 'Салями, сыр, баварские специи, томат', 101000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1506354666786-959d6d497f1a?auto=format&fit=crop&w=900&q=80', 29, 4.6, 'обновили', true),
  ('Техас', 'Курица, сладкий перец, лук, сыр, томатный соус', 108000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1594007654729-407eedc4be65?auto=format&fit=crop&w=900&q=80', 25, 4.8, 'новинка', true),
  ('Супримо', 'Курица, говядина, сыр, перец, оливки, томат', 123000, 'Пиццы', 'Dodo', 'https://images.unsplash.com/photo-1464219222984-216ebffaabe3?auto=format&fit=crop&w=900&q=80', 22, 4.9, 'хит', true),
  ('Комбо-банкет', 'Пицца, напитки, соус и десерт в одной подборке', 239000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80', 18, 4.7, 'новинка', true),
  ('Семейный сет', 'Две пиццы, напитки и закуски для компании', 334000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1590947132387-155cc02f3212?auto=format&fit=crop&w=900&q=80', 15, 4.8, 'хит', true),
  ('Горячий вечер', 'Комбо из пиццы, картофеля и напитка на двоих', 259000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=900&q=80', 21, 4.6, NULL, true),
  ('Додо-старт', 'Маленькое комбо с базовой пиццей и напитком', 149000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 40, 4.4, 'выгодно', true),
  ('Пицца + десерт', 'Пицца и сладкий комплимент к вашему заказу', 189000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80', 26, 4.5, 'выгодно', true),
  ('Комбо-сюрприз', 'Соберите набор из любимой пиццы и напитков', 219000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80', 17, 4.6, 'новинка', true),
  ('Пикник-комбо', 'Лёгкий набор для домашнего вечера', 206000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80', 20, 4.5, NULL, true),
  ('Классик-комбо', 'Одна пицца, один напиток, несколько закусок', 214000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1555807870-9f8c56a81d7d?auto=format&fit=crop&w=900&q=80', 24, 4.7, 'хит', true),
  ('Turbo combo', 'Быстрый и насыщенный набор на большую компанию', 279000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1528137871618-79d6c5b9dd5f?auto=format&fit=crop&w=900&q=80', 19, 4.6, 'обновили', true),
  ('Вечерний сет', 'Сбалансированное комбо для уютного ужина', 243000, 'Комбо', 'Dodo', 'https://images.unsplash.com/photo-1548365328-9f547fb9587a?auto=format&fit=crop&w=900&q=80', 16, 4.8, 'хит', true),
  ('Картофель дольками', 'Хрустящий картофель с розмарином и чесночным соусом', 35000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80', 74, 4.4, NULL, true),
  ('Куриные наггетсы', 'Золотистые кусочки курицы с хрустящей корочкой', 52000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=80', 62, 4.5, 'хит', true),
  ('Сырные палочки', 'Тёплые палочки с сырной начинкой и соусом', 45000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1614708761012-4b1a34153c6b?auto=format&fit=crop&w=900&q=80', 58, 4.6, 'новинка', true),
  ('Брускетта с томатом', 'Сочное летнее блюдо с базиликом и маслом', 39000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=900&q=80', 60, 4.3, NULL, true),
  ('Мини-роял', 'Уникальная закуска с сыром и травами', 47000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80', 54, 4.7, 'обновили', true),
  ('Острые крылышки', 'Хрустящие крылышки с фирменным соусом', 61000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=900&q=80', 49, 4.6, 'хит', true),
  ('Салат Цезарь', 'Свежий салат с курицей и сыром', 57000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1546793665-c74683f339c1?auto=format&fit=crop&w=900&q=80', 52, 4.5, 'выгодно', true),
  ('Куриные рулетики', 'Лёгкая закуска с пикантной начинкой', 51000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=900&q=80', 56, 4.4, NULL, true),
  ('Грибной микс', 'Нежные грибы, специи, соус и хрустящая текстура', 42000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=80', 63, 4.3, NULL, true),
  ('Сырный хлеб', 'Поджаренный хлеб с нежным сыром и травами', 38000, 'Закуски', 'Dodo', 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?auto=format&fit=crop&w=900&q=80', 70, 4.2, 'выгодно', true),
  ('Кола 0.5', 'Классический напиток для любого заказа', 18000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=900&q=80', 88, 4.2, NULL, true),
  ('Лимонад', 'Освежающий лимонад с ярким цитрусовым вкусом', 21000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=900&q=80', 82, 4.5, 'новинка', true),
  ('Вода 0.5', 'Натуральная вода без газа', 12000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=900&q=80', 95, 4.1, NULL, true),
  ('Мохито', 'Лёгкий прохладительный напиток с лаймом', 29000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=900&q=80', 61, 4.7, 'новинка', true),
  ('Латте', 'Нежный кофе с молочной пеной', 26000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80', 67, 4.7, 'хит', true),
  ('Эспрессо', 'Крепкий и ароматный кофе', 16000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=80', 71, 4.6, 'выгодно', true),
  ('Фанта', 'Газированный напиток с фруктовым вкусом', 19000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=900&q=80', 80, 4.1, NULL, true),
  ('Чай зелёный', 'Освежающий и мягкий зелёный чай', 14000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80', 76, 4.4, NULL, true),
  ('Сок яблочный', 'Свежевыжатый вкус яблока и витаминов', 17000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=900&q=80', 84, 4.2, NULL, true),
  ('Коктейль клубника', 'Лёгкий фруктовый коктейль с ягодным оттенком', 31000, 'Напитки', 'Dodo', 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=80', 58, 4.8, 'новинка', true),
  ('Чизкейк NY', 'Классический нью-йоркский чизкейк со смородиной', 45000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1533134242443-d6ddb287dce3?auto=format&fit=crop&w=900&q=80', 51, 4.8, 'выгодно', true),
  ('Тирамису', 'Лёгкий десерт с кофе и сливочным кремом', 43000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=900&q=80', 46, 4.9, 'хит', true),
  ('Шоколадный фондан', 'Тёплый шоколадный десерт с жидкой серединой', 48000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80', 42, 4.7, 'новинка', true),
  ('Брауни', 'Шоколадный десерт с плотной текстурой', 35000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80', 54, 4.5, NULL, true),
  ('Торт Москва', 'Классический десерт с кремом и ягодами', 51000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=80', 38, 4.8, 'обновили', true),
  ('Панакота', 'Нежная сливочная панакота с ягодным соусом', 41000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=80', 45, 4.4, NULL, true),
  ('Макаруны', 'Премиальный десерт с кремовой начинкой', 39000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1558326567-98ae2405596b?auto=format&fit=crop&w=900&q=80', 49, 4.6, 'новинка', true),
  ('Ягодный чизкейк', 'Чизкейк с свежей ягодной прослойкой', 47000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1533134242443-d6ddb287dce3?auto=format&fit=crop&w=900&q=80', 40, 4.7, 'выгодно', true),
  ('Пирожное Легенда', 'Нежный десерт с кремом, шоколадом и ванилью', 32000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=900&q=80', 55, 4.5, NULL, true),
  ('Суфле с ванилью', 'Лёгкое и воздушное суфле для любителей сладкого', 36000, 'Десерты', 'Dodo', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=80', 43, 4.3, 'выгодно', true)
on conflict (name, category) do update
set
  description = excluded.description,
  price = excluded.price,
  brand = excluded.brand,
  image_url = excluded.image_url,
  stock = excluded.stock,
  rating = excluded.rating,
  badge = excluded.badge,
  is_active = excluded.is_active;
