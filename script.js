// ============================================================
//  BunnyClothing — script.js
//  Autor: Junior Dev
//  POO con clases Producto, Carrito y Tienda
// ============================================================

// ============================================================
//  CLASE: Producto
// ============================================================
class Producto {
  constructor(id, nombre, precio, imagen, categoria, badge = null) {
    this.id = id;
    this.nombre = nombre;
    this.precio = precio;
    this.imagen = imagen;
    this.categoria = categoria;
    this.badge = badge; // "Nuevo", "Sale", etc.
  }

  // Formatea el precio en pesos colombianos (COP)
  // Usa Intl.NumberFormat para separadores de miles correctos
  // Ejemplo: 89990 → $ 89.990
  getPrecioFormateado() {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(this.precio);
  }

  // Devuelve el HTML de la card del producto
  renderCard() {
    const badgeHTML = this.badge
      ? `<span class="product-card__badge ${this.badge === 'Sale' ? 'product-card__badge--sale' : ''}">${this.badge}</span>`
      : '';

    return `
      <article class="product-card" data-id="${this.id}">
        <div class="product-card__img-wrap">
          <img
            class="product-card__img"
            src="${this.imagen}"
            alt="${this.nombre}"
            loading="lazy"
            onerror="this.src='https://via.placeholder.com/400x500/f3ede3/8b6f4e?text=BunnyClothing'"
          />
          ${badgeHTML}
        </div>
        <div class="product-card__body">
          <p class="product-card__cat">${this.categoria}</p>
          <h3 class="product-card__name">${this.nombre}</h3>
          <p class="product-card__price">${this.getPrecioFormateado()}</p>
          <button class="product-card__add" data-id="${this.id}">
            Agregar al carrito
          </button>
        </div>
      </article>
    `;
  }
}

// ============================================================
//  CLASE: Carrito
// ============================================================
class Carrito {
  constructor() {
    this.items = []; // Array de { producto, cantidad }
  }

  // Agrega un producto al carrito o incrementa cantidad
  agregarProducto(producto, cantidad = 1) {
    const existente = this.items.find(i => i.producto.id === producto.id);
    if (existente) {
      existente.cantidad += cantidad;
    } else {
      this.items.push({ producto, cantidad });
    }
    this.renderizar();
    this._actualizarContador();
  }

  // Elimina un producto del carrito por id
  eliminarProducto(id) {
    this.items = this.items.filter(i => i.producto.id !== id);
    this.renderizar();
    this._actualizarContador();
  }

  // Incrementa la cantidad de un producto
  incrementarCantidad(id) {
    const item = this.items.find(i => i.producto.id === id);
    if (item) item.cantidad++;
    this.renderizar();
    this._actualizarContador();
  }

  // Decrementa la cantidad; si llega a 0, elimina el producto
  decrementarCantidad(id) {
    const item = this.items.find(i => i.producto.id === id);
    if (item) {
      item.cantidad--;
      if (item.cantidad <= 0) this.eliminarProducto(id);
      else {
        this.renderizar();
        this._actualizarContador();
      }
    }
  }

  // Calcula el total del carrito
  calcularTotal() {
    return this.items.reduce((acc, i) => acc + i.producto.precio * i.cantidad, 0);
  }

  // Vacía el carrito
  vaciarCarrito() {
    this.items = [];
    this.renderizar();
    this._actualizarContador();
  }

  // Retorna la cantidad total de artículos
  cantidadTotal() {
    return this.items.reduce((acc, i) => acc + i.cantidad, 0);
  }

  // Actualiza el badge del botón carrito
  _actualizarContador() {
    const count = document.getElementById('cartCount');
    if (count) count.textContent = this.cantidadTotal();
  }

  // Renderiza el carrito en el DOM
  renderizar() {
    const contenedor = document.getElementById('cartItems');
    const totalEl    = document.getElementById('cartTotal');
    if (!contenedor || !totalEl) return;

    if (this.items.length === 0) {
      contenedor.innerHTML = `<p class="cart-empty-msg">Tu carrito está vacío 🐰</p>`;
      totalEl.textContent = '$ 0';
      return;
    }

    contenedor.innerHTML = this.items.map(({ producto, cantidad }) => `
      <div class="cart-item" data-id="${producto.id}">
        <img
          class="cart-item__img"
          src="${producto.imagen}"
          alt="${producto.nombre}"
          onerror="this.src='https://via.placeholder.com/70x70/f3ede3/8b6f4e?text=🐰'"
        />
        <div class="cart-item__info">
          <span class="cart-item__name">${producto.nombre}</span>
          <span class="cart-item__price">${producto.getPrecioFormateado()}</span>
          <div class="cart-item__controls">
            <button class="qty-btn" data-action="dec" data-id="${producto.id}">−</button>
            <span class="qty-value">${cantidad}</span>
            <button class="qty-btn" data-action="inc" data-id="${producto.id}">+</button>
          </div>
        </div>
        <button class="cart-item__remove" data-id="${producto.id}">✕</button>
      </div>
    `).join('');

    totalEl.textContent = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(this.calcularTotal());

    // Eventos de los botones dentro del carrito (delegación)
    contenedor.querySelectorAll('.cart-item__remove').forEach(btn => {
      btn.addEventListener('click', () => this.eliminarProducto(Number(btn.dataset.id)));
    });

    contenedor.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        btn.dataset.action === 'inc'
          ? this.incrementarCantidad(id)
          : this.decrementarCantidad(id);
      });
    });
  }
}

// ============================================================
//  CLASE: Tienda (ProductoController)
// ============================================================
class Tienda {
  constructor(productos, carrito) {
    this.productos    = productos;
    this.carrito      = carrito;
    this.filtroActual = 'todos';
    this.busqueda     = '';
  }

  // Filtra los productos según categoría y búsqueda
  _getProductosFiltrados() {
    return this.productos.filter(p => {
      const matchCat    = this.filtroActual === 'todos' || p.categoria === this.filtroActual;
      const matchSearch = p.nombre.toLowerCase().includes(this.busqueda.toLowerCase()) ||
                          p.categoria.toLowerCase().includes(this.busqueda.toLowerCase());
      return matchCat && matchSearch;
    });
  }

  // Renderiza el catálogo en el DOM
  renderizarCatalogo() {
    const catalogo = document.getElementById('catalog');
    const titulo   = document.getElementById('catalogTitle');
    const count    = document.getElementById('catalogCount');
    if (!catalogo) return;

    const filtrados = this._getProductosFiltrados();

    // Título dinámico
    const nombres = {
      todos: 'Todos los productos',
      hombre: 'Ropa Hombre',
      mujer: 'Ropa Mujer',
      perfumes: 'Perfumes',
      accesorios: 'Accesorios',
    };
    if (titulo) titulo.textContent = nombres[this.filtroActual] || 'Productos';
    if (count) count.textContent = `${filtrados.length} producto${filtrados.length !== 1 ? 's' : ''}`;

    if (filtrados.length === 0) {
      catalogo.innerHTML = `<p class="no-results">No encontramos resultados 🐰</p>`;
      return;
    }

    catalogo.innerHTML = filtrados
      .map((p, idx) => {
        const card = p.renderCard();
        // Añadir delay escalonado para animación
        return card.replace('class="product-card"', `class="product-card" style="animation-delay:${idx * 0.05}s"`);
      })
      .join('');

    // Event delegation para botones "Agregar al carrito"
    catalogo.querySelectorAll('.product-card__add').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const producto = this.productos.find(p => p.id === id);
        if (producto) {
          this.carrito.agregarProducto(producto);
          mostrarToast(`¡${producto.nombre} agregado! 🐰`);
        }
      });
    });
  }

  // Establece el filtro de categoría
  setFiltro(categoria) {
    this.filtroActual = categoria;
    this.renderizarCatalogo();
  }

  // Establece la búsqueda
  setBusqueda(texto) {
    this.busqueda = texto;
    this.renderizarCatalogo();
  }
}

// ============================================================
//  DATOS: 5 productos por categoría
// ============================================================
const catalogoProductos = [
  // ---- HOMBRE ----
  // Precios en pesos colombianos (COP), sin decimales, sin puntos duplicados
  new Producto(1,  'Camiseta Diesel Hombre',       108990, '/img/CamisetaHom.webp',  'hombre', 'Nuevo'),
  new Producto(2,  'Buzo RVCA Hombre',       120990, '/img/BuzoHom.webp',      'hombre'),
  new Producto(3,  'Jean Chevignon Hombre',    119990, '/img/JeanHomb.webp',  'hombre', 'Sale'),
  new Producto(4,  'Pantalóneta Oakley Hombre',     59990, '/img/PantalonetaHom.jpeg',  'hombre'),
  new Producto(5,  'Tenis Oakley Hombre',        349990, '/img/TenisHomb.jpeg',      'hombre', 'Nuevo'),

  // ---- MUJER ----
  new Producto(6,  'Buzo SuperDry Mujer',      104990, '/img/BusoMujer.webp',   'mujer', 'Nuevo'),
  new Producto(7,  'Camiseta Americanino Mujer', 70990, '/img/CamisetaMuj.webp',     'mujer'),
  new Producto(8,  'Jean Chevignon Mujer',   129990, '/img/JeanMujer.webp',    'mujer', 'Sale'),
  new Producto(9,  'Vestido Diesel Mujer',      109990, '/img/VestidoMujer.webp',     'mujer'),
  new Producto(10, 'Tenis New Balance Mujer', 406990, '/img/TenisMujer.webp',  'mujer', 'Nuevo'),

  // ---- PERFUMES ----
  new Producto(11, 'Eau de Parfum Velvet Rose',  89990, '/img/PerfumeUno.webp', 'perfumes', 'Nuevo'),
  new Producto(12, 'Cologne Boisé Sauvage',      79990, '/img/PerfumeDos.webp', 'perfumes'),
  new Producto(13, 'Eau de Toilette Citrus',     59990, '/img/PerfumeTres.webp', 'perfumes'),
  new Producto(14, 'Perfume Oud & Amber',        99990, '/img/PerfumeCuatro.webp', 'perfumes', 'Sale'),
  new Producto(15, 'Fragrance Fleur Blanche',    74990, '/img/PerfumeCinco.webp', 'perfumes', 'Nuevo'),

  // ---- ACCESORIOS ----
  new Producto(16, 'Gorra Oakley Hombre',          99990, '/img/AccesorioUno.jpeg',    'accesorios', 'Nuevo'),
  new Producto(17, 'Bolso Cuero Monastery',      139990, '/img/AccesorioDos.webp',    'accesorios'),
  new Producto(18, 'Billetera Piel Marrón',       74990, '/img/AccesorioTres.webp', 'accesorios'),
  new Producto(19, 'Reloj Tissot Mujer',         344990, '/img/AccesorioCuatro.webp', 'accesorios', 'Sale'),
  new Producto(20, 'Reloj Diesel Mujer',     544990, '/img/AccesorioCinco.webp',  'accesorios', 'Nuevo'),
];

// ============================================================
//  UTILIDAD: Toast notification
// ============================================================
function mostrarToast(mensaje) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = mensaje;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
}

// ============================================================
//  INICIALIZACIÓN
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  const carrito = new Carrito();
  const tienda  = new Tienda(catalogoProductos, carrito);

  // Renderizar catálogo inicial
  tienda.renderizarCatalogo();

  // --- Filtros de navegación ---
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      tienda.setFiltro(link.dataset.filter);
    });
  });

  // --- Búsqueda ---
  document.getElementById('searchInput').addEventListener('input', (e) => {
    tienda.setBusqueda(e.target.value);
  });

  // --- Abrir/cerrar carrito ---
  const cartSidebar = document.getElementById('cartSidebar');
  const cartOverlay = document.getElementById('cartOverlay');

  function abrirCarrito() {
    cartSidebar.classList.add('open');
    cartOverlay.classList.add('visible');
    document.body.style.overflow = 'hidden';
  }

  function cerrarCarrito() {
    cartSidebar.classList.remove('open');
    cartOverlay.classList.remove('visible');
    document.body.style.overflow = '';
  }

  document.getElementById('cartToggle').addEventListener('click', abrirCarrito);
  document.getElementById('cartClose').addEventListener('click', cerrarCarrito);
  cartOverlay.addEventListener('click', cerrarCarrito);

  // --- Vaciar carrito ---
  document.getElementById('cartEmpty').addEventListener('click', () => {
    if (carrito.cantidadTotal() === 0) return;
    carrito.vaciarCarrito();
    mostrarToast('Carrito vaciado 🐰');
  });

  // --- Hero CTA → scroll al catálogo ---
  document.getElementById('heroCta').addEventListener('click', () => {
    document.querySelector('.main').scrollIntoView({ behavior: 'smooth' });
  });

  // Inicializar renderizado del carrito
  carrito.renderizar();
});
