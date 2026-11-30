import 'dotenv/config';
import bcrypt from 'bcrypt';
import db from '../config/db.js';

const SEED_ITEMS = [
  { title: 'El Padrino', type: 'movie', creator: 'Francis Ford Coppola', year: 1972, poster_url: '/images/posters/el-padrino.jpg', description: 'Saga de una familia mafiosa en Nueva York y el relevo generacional en su cúpula.' },
  { title: 'Pulp Fiction', type: 'movie', creator: 'Quentin Tarantino', year: 1994, poster_url: '/images/posters/pulp-fiction.jpg', description: 'Historias cruzadas de criminales en Los Ángeles contadas de forma no lineal.' },
  { title: 'Parásitos', type: 'movie', creator: 'Bong Joon-ho', year: 2019, poster_url: '/images/posters/parasitos.png', description: 'Una familia humilde se infiltra en la vida de una familia adinerada.' },
  { title: 'Matrix', type: 'movie', creator: 'Lana y Lilly Wachowski', year: 1999, poster_url: '/images/posters/matrix.png', description: 'Un programador descubre que la realidad es una simulación.' },
  { title: 'Cien años de soledad', type: 'book', creator: 'Gabriel García Márquez', year: 1967, poster_url: '/images/posters/cien-anos-de-soledad.png', description: 'La historia de la familia Buendía en el pueblo ficticio de Macondo.' },
  { title: '1984', type: 'book', creator: 'George Orwell', year: 1949, poster_url: '/images/posters/1984.jpg', description: 'Distopía sobre un régimen totalitario que vigila y manipula a toda la población.' },
  { title: 'Don Quijote de la Mancha', type: 'book', creator: 'Miguel de Cervantes', year: 1605, poster_url: '/images/posters/don-quijote.jpg', description: 'Un hidalgo enloquecido por los libros de caballerías sale en busca de aventuras.' },
  { title: 'El nombre del viento', type: 'book', creator: 'Patrick Rothfuss', year: 2007, poster_url: '/images/posters/el-nombre-del-viento.jpg', description: 'Kvothe cuenta su vida: de huérfano a mago legendario.' },
  { title: 'Breaking Bad', type: 'series', creator: 'Vince Gilligan', year: 2008, poster_url: '/images/posters/breaking-bad.jpg', description: 'Un profesor de química con cáncer se convierte en fabricante de metanfetamina.' },
  { title: 'Black Mirror', type: 'series', creator: 'Charlie Brooker', year: 2011, poster_url: '/images/posters/black-mirror.jpg', description: 'Antología sobre los efectos oscuros de la tecnología en la sociedad.' },
  { title: 'La casa de papel', type: 'series', creator: 'Álex Pina', year: 2017, poster_url: '/images/posters/la-casa-de-papel.jpg', description: 'Un grupo de atracadores toma la Fábrica Nacional de Moneda y Timbre.' },
  { title: 'The Legend of Zelda: Breath of the Wild', type: 'game', creator: 'Nintendo', year: 2017, poster_url: '/images/posters/zelda-breath-of-the-wild.jpg', description: 'Aventura de mundo abierto en el reino de Hyrule.' },
];

export async function initDb() {
  if (!(await db.schema.hasTable('users'))) {
    await db.schema.createTable('users', (t) => {
      t.increments('id').primary();
      t.string('username', 30).notNullable().unique();
      t.string('email', 255).notNullable().unique();
      t.string('password_hash', 100).notNullable();
      t.string('role', 10).notNullable().defaultTo('user');
      t.timestamp('created_at').notNullable().defaultTo(db.fn.now());
    });
    await db.raw(`ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('user','admin'))`);
  }

  if (!(await db.schema.hasTable('items'))) {
    await db.schema.createTable('items', (t) => {
      t.increments('id').primary();
      t.string('title', 200).notNullable();
      t.string('type', 20).notNullable();
      t.string('creator', 200).notNullable();
      t.integer('year');
      t.text('description');
      t.text('poster_url');
      t.timestamp('created_at').notNullable().defaultTo(db.fn.now());
    });
    await db.raw(`ALTER TABLE items ADD CONSTRAINT items_type_check CHECK (type IN ('movie','book','series','game','other'))`);
  }

  // Actualiza también las bases de datos creadas antes de añadir los carteles.
  if (!(await db.schema.hasColumn('items', 'poster_url'))) {
    await db.schema.alterTable('items', (t) => t.text('poster_url'));
    for (const item of SEED_ITEMS.filter((item) => item.poster_url)) {
      await db('items').where({ title: item.title, type: item.type, year: item.year })
        .whereNull('poster_url').update({ poster_url: item.poster_url });
    }
  }

  if (!(await db.schema.hasTable('reviews'))) {
    await db.schema.createTable('reviews', (t) => {
      t.increments('id').primary();
      t.integer('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      t.integer('item_id').notNullable().references('id').inTable('items').onDelete('CASCADE');
      t.smallint('rating').notNullable();
      t.text('comment').notNullable();
      t.timestamp('created_at').notNullable().defaultTo(db.fn.now());
      t.timestamp('updated_at').notNullable().defaultTo(db.fn.now());
      t.unique(['user_id', 'item_id']); // una reseña por usuario y elemento
    });
    await db.raw(`ALTER TABLE reviews ADD CONSTRAINT reviews_rating_check CHECK (rating BETWEEN 1 AND 5)`);
    await db.raw('CREATE INDEX reviews_item_id_idx ON reviews (item_id)');
  }

  // Administrador inicial
  const adminExists = await db('users').where({ role: 'admin' }).first();
  if (!adminExists) {
    const { ADMIN_EMAIL, ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;
    if (ADMIN_EMAIL && ADMIN_USERNAME && ADMIN_PASSWORD) {
      const password_hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
      await db('users').insert({
        username: ADMIN_USERNAME,
        email: ADMIN_EMAIL.toLowerCase(),
        password_hash,
        role: 'admin',
      });
      console.log(`[db] Administrador creado: ${ADMIN_EMAIL}`);
    } else {
      console.warn('[db] No hay ADMIN_* en el entorno: no se ha creado administrador');
    }
  }

  // Datos de ejemplo (solo si el catálogo está vacío)
  const { count } = await db('items').count('* as count').first();
  if (Number(count) === 0) {
    await db('items').insert(SEED_ITEMS);
    console.log(`[db] ${SEED_ITEMS.length} elementos de ejemplo insertados`);
  }

  // Completa las portadas de una instalación anterior una sola vez.
  if (!(await db.schema.hasTable('app_migrations'))) {
    await db.schema.createTable('app_migrations', (t) => t.string('name', 100).primary());
  }
  const migration = 'covers_books_series_game';
  if (!(await db('app_migrations').where({ name: migration }).first())) {
    await db.transaction(async (trx) => {
      for (const item of SEED_ITEMS.filter((item) => item.type !== 'movie')) {
        await trx('items').where({ title: item.title, type: item.type, creator: item.creator, year: item.year })
          .whereNull('poster_url').update({ poster_url: item.poster_url });
      }
      await trx('app_migrations').insert({ name: migration });
    });
  }
}

// Permite ejecutarlo con `npm run db:init`
if (import.meta.url === `file://${process.argv[1]}`) {
  initDb()
    .then(() => db.destroy())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
