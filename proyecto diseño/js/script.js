// ===== Pedidos - script.js =====
// Carga el catálogo de productos desde data/productos.json
// y permite armar un pedido con esos productos.

const RUTA_JSON = 'data/productos.json';
const RUTA_ICONOS = 'images/icons/';
const CLAVE_ALMACENAMIENTO = 'pedidos_productos_agregados';

let productos = [];
let categoriaActual = 'todos';
let terminoBusqueda = '';
let carrito = []; // { producto, cantidad }

const contenedorProductos = document.getElementById('productos');
const contenedorEstado = document.getElementById('estado');
const mensajeCarga = document.getElementById('mensaje-carga');
const buscador = document.getElementById('buscador');
const botonesFiltro = document.querySelectorAll('.filtro-btn');

// Elementos del modal de detalle
const modal = document.getElementById('modal');
const modalImagen = document.getElementById('modal-imagen');
const modalNombre = document.getElementById('modal-nombre');
const modalExtra = document.getElementById('modal-extra');
const modalCategoria = document.getElementById('modal-categoria');
const modalStock = document.getElementById('modal-stock');
const modalPrecio = document.getElementById('modal-precio');
const modalCantidad = document.getElementById('modal-cantidad');
const modalAgregarBtn = document.getElementById('modal-agregar-btn');
const botonCerrarModal = document.getElementById('cerrar-modal');

// Elementos del carrito / pedido
const btnCarrito = document.getElementById('btn-carrito');
const contadorCarrito = document.getElementById('contador-carrito');
const panelCarrito = document.getElementById('panel-carrito');
const overlayCarrito = document.getElementById('overlay-carrito');
const cerrarCarritoBtn = document.getElementById('cerrar-carrito');
const listaCarrito = document.getElementById('lista-carrito');
const totalCarritoSpan = document.getElementById('total-carrito');
const nombreClienteInput = document.getElementById('nombre-cliente');
const btnConfirmarPedido = document.getElementById('btn-confirmar-pedido');

let productoSeleccionado = null;

// ===== Cargar el JSON =====
async function cargarProductos() {
    try {
        const respuesta = await fetch(RUTA_JSON);
        if (!respuesta.ok) {
            throw new Error(`Error HTTP: ${respuesta.status}`);
        }
        const productosBase = await respuesta.json();
        const productosAgregados = cargarProductosGuardadosLocalmente();

        productos = [...productosBase, ...productosAgregados];

        // Normaliza nombres con espacios sobrantes ("bateria ", "telefono ")
        productos.forEach((p) => {
            p.Nombre = (p.Nombre || '').trim();
        });
        contenedorEstado.classList.add('oculto');
        renderizarProductos();
    } catch (error) {
        console.error('No se pudo cargar el catálogo:', error);
        mensajeCarga.textContent =
            'No se pudo cargar el catálogo de productos. Verifica que el archivo data/productos.json exista y que estés viendo el sitio desde un servidor local.';
    }
}

// ===== Productos agregados desde el formulario (persisten en este navegador) =====
function cargarProductosGuardadosLocalmente() {
    try {
        const guardado = localStorage.getItem(CLAVE_ALMACENAMIENTO);
        return guardado ? JSON.parse(guardado) : [];
    } catch (error) {
        console.error('No se pudieron leer los productos guardados localmente:', error);
        return [];
    }
}

function guardarProductosLocalmente() {
    // Los productos base vienen del JSON original; solo persistimos los
    // que el usuario agregó desde el formulario (marcados con _agregadoLocal).
    const agregados = productos.filter((p) => p._agregadoLocal);
    try {
        localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(agregados));
    } catch (error) {
        console.error('No se pudieron guardar los productos localmente:', error);
    }
}

function generarIdentificador() {
    return (
        Math.random().toString(16).slice(2, 6) +
        Date.now().toString(16).slice(-4)
    );
}

// ===== Precio de venta (base + utilidad) =====
function precioVenta(producto) {
    return (producto.Precio_Base || 0) + (producto.Utilidad || 0);
}

// ===== Formatear precio en colones =====
function formatearPrecio(valor) {
    return new Intl.NumberFormat('es-CR').format(Math.round(valor));
}

// ===== Elegir imagen según el nombre / categoría del producto =====
function obtenerImagen(producto) {
    const nombre = (producto.Nombre || '').toLowerCase();

    if (nombre.includes('laptop') || nombre.includes('computad')) {
        return RUTA_ICONOS + 'laptop.svg';
    }
    if (nombre.includes('bateria') || nombre.includes('batería') || nombre.includes('pila')) {
        return RUTA_ICONOS + 'bateria.svg';
    }
    if (nombre.includes('telefono') || nombre.includes('teléfono') || nombre.includes('celular')) {
        return RUTA_ICONOS + 'telefono.svg';
    }
    if (producto.Categoria === 'Perecedero') {
        return RUTA_ICONOS + 'perecedero.svg';
    }
    return RUTA_ICONOS + 'electronico.svg';
}

// ===== Texto de información extra según el tipo de producto =====
function infoExtra(producto) {
    if (producto.Categoria === 'Perecedero') {
        const partes = [];
        if (producto.Fecha_vencimiento) {
            const fecha = new Date(producto.Fecha_vencimiento);
            partes.push(`Vence: ${fecha.toLocaleDateString('es-CR')}`);
        }
        if (producto.Temperatura !== undefined) {
            partes.push(`${producto.Temperatura}°C`);
        }
        return partes.join(' · ');
    }
    // Electronico (u otro tipo con estos campos)
    const partes = [];
    if (producto.Meses_Garantia !== undefined) {
        partes.push(`Garantía: ${producto.Meses_Garantia} meses`);
    }
    if (producto.Voltaje !== undefined && producto.Voltaje >= 0) {
        partes.push(`${producto.Voltaje}V`);
    }
    return partes.join(' · ');
}

// ===== Crear la tarjeta HTML de un producto =====
function crearTarjeta(producto) {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'tarjeta-producto';
    tarjeta.setAttribute('data-id', producto.Identificador);

    const stockBajo = producto.Stock_Actual <= 3;

    tarjeta.innerHTML = `
        <div class="img-wrap">
            <img src="${obtenerImagen(producto)}" alt="${producto.Nombre}" loading="lazy">
        </div>
        <div class="tarjeta-info">
            <span class="etiqueta ${producto.Categoria}">${producto.Categoria}</span>
            <h3>${producto.Nombre}</h3>
            <p class="info-extra">${infoExtra(producto)}</p>
            <div class="tarjeta-pie">
                <span class="precio">₡${formatearPrecio(precioVenta(producto))}</span>
                <span class="${stockBajo ? 'stock-bajo' : ''}">Stock: ${producto.Stock_Actual}</span>
            </div>
        </div>
    `;

    tarjeta.addEventListener('click', () => abrirModal(producto));
    return tarjeta;
}

// ===== Renderizar la lista filtrada de productos =====
function renderizarProductos() {
    contenedorProductos.innerHTML = '';

    const filtrados = productos.filter((p) => {
        const coincideCategoria =
            categoriaActual === 'todos' || p.Categoria === categoriaActual;
        const coincideBusqueda = p.Nombre.toLowerCase().includes(
            terminoBusqueda.toLowerCase()
        );
        return coincideCategoria && coincideBusqueda;
    });

    if (filtrados.length === 0) {
        contenedorEstado.classList.remove('oculto');
        mensajeCarga.textContent = 'No se encontraron productos con ese criterio.';
        return;
    }

    contenedorEstado.classList.add('oculto');

    const fragmento = document.createDocumentFragment();
    filtrados.forEach((producto) => {
        fragmento.appendChild(crearTarjeta(producto));
    });
    contenedorProductos.appendChild(fragmento);
}

// ===== Modal de detalle =====
function abrirModal(producto) {
    productoSeleccionado = producto;
    modalImagen.src = obtenerImagen(producto);
    modalImagen.alt = producto.Nombre;
    modalNombre.textContent = producto.Nombre;
    modalExtra.textContent = infoExtra(producto);
    modalCategoria.textContent = producto.Categoria;
    modalCategoria.className = 'etiqueta ' + producto.Categoria;
    modalStock.textContent = producto.Stock_Actual;
    modalPrecio.textContent = formatearPrecio(precioVenta(producto));
    modalCantidad.value = 1;
    modalCantidad.max = producto.Stock_Actual || 1;
    modal.classList.remove('oculto');
    document.body.style.overflow = 'hidden';
}

function cerrarModal() {
    modal.classList.add('oculto');
    document.body.style.overflow = '';
}

botonCerrarModal.addEventListener('click', cerrarModal);
modal.addEventListener('click', (evento) => {
    if (evento.target === modal) cerrarModal();
});
document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') {
        cerrarModal();
        cerrarCarrito();
    }
});

modalAgregarBtn.addEventListener('click', () => {
    const cantidad = Math.max(1, parseInt(modalCantidad.value, 10) || 1);
    agregarAlCarrito(productoSeleccionado, cantidad);
    cerrarModal();
    abrirCarrito();
});

// ===== Filtros por categoría =====
botonesFiltro.forEach((boton) => {
    boton.addEventListener('click', () => {
        botonesFiltro.forEach((b) => b.classList.remove('activo'));
        boton.classList.add('activo');
        categoriaActual = boton.getAttribute('data-categoria');
        renderizarProductos();
    });
});

// ===== Buscador =====
buscador.addEventListener('input', (evento) => {
    terminoBusqueda = evento.target.value;
    renderizarProductos();
});

// ===== Carrito / pedido =====
function agregarAlCarrito(producto, cantidad) {
    const existente = carrito.find(
        (item) => item.producto.Identificador === producto.Identificador
    );
    if (existente) {
        existente.cantidad += cantidad;
    } else {
        carrito.push({ producto, cantidad });
    }
    renderizarCarrito();
}

function quitarDelCarrito(id) {
    carrito = carrito.filter((item) => item.producto.Identificador !== id);
    renderizarCarrito();
}

function cambiarCantidad(id, delta) {
    const item = carrito.find((i) => i.producto.Identificador === id);
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) {
        quitarDelCarrito(id);
    } else {
        renderizarCarrito();
    }
}

function renderizarCarrito() {
    const totalItems = carrito.reduce((acc, i) => acc + i.cantidad, 0);
    contadorCarrito.textContent = totalItems;

    listaCarrito.innerHTML = '';

    if (carrito.length === 0) {
        listaCarrito.innerHTML = '<p style="padding:20px 0;color:#888;">Tu pedido está vacío.</p>';
    }

    let total = 0;

    carrito.forEach((item) => {
        const subtotal = precioVenta(item.producto) * item.cantidad;
        total += subtotal;

        const fila = document.createElement('div');
        fila.className = 'item-carrito';
        fila.innerHTML = `
            <div class="info">
                <strong>${item.producto.Nombre}</strong><br>
                <small>₡${formatearPrecio(precioVenta(item.producto))} c/u</small>
            </div>
            <div class="cantidad-controles">
                <button class="menos">-</button>
                <span>${item.cantidad}</span>
                <button class="mas">+</button>
                <button class="quitar" title="Quitar">🗑</button>
            </div>
        `;

        fila.querySelector('.menos').addEventListener('click', () =>
            cambiarCantidad(item.producto.Identificador, -1)
        );
        fila.querySelector('.mas').addEventListener('click', () =>
            cambiarCantidad(item.producto.Identificador, 1)
        );
        fila.querySelector('.quitar').addEventListener('click', () =>
            quitarDelCarrito(item.producto.Identificador)
        );

        listaCarrito.appendChild(fila);
    });

    totalCarritoSpan.textContent = formatearPrecio(total);
}

function abrirCarrito() {
    panelCarrito.classList.remove('oculto');
    overlayCarrito.classList.remove('oculto');
}

function cerrarCarrito() {
    panelCarrito.classList.add('oculto');
    overlayCarrito.classList.add('oculto');
}

btnCarrito.addEventListener('click', abrirCarrito);
cerrarCarritoBtn.addEventListener('click', cerrarCarrito);
overlayCarrito.addEventListener('click', cerrarCarrito);

// ===== Confirmar pedido (genera y descarga el JSON del pedido) =====
btnConfirmarPedido.addEventListener('click', () => {
    if (carrito.length === 0) {
        alert('Agrega al menos un producto antes de confirmar el pedido.');
        return;
    }
    const nombreCliente = nombreClienteInput.value.trim();
    if (!nombreCliente) {
        alert('Por favor ingresa el nombre del cliente.');
        return;
    }

    const pedido = {
        Numero_pedido: 'P-' + Date.now().toString(36).toUpperCase(),
        Fecha: new Date().toISOString(),
        Nombre_cliente: nombreCliente,
        Lista_productos: carrito.map((item) => ({
            Identificador: item.producto.Identificador,
            Nombre: item.producto.Nombre,
            Precio_Base: precioVenta(item.producto),
            Categoria: item.producto.Categoria,
            Cantidad: item.cantidad,
        })),
        Estado: 'Pendiente',
    };

    const blob = new Blob([JSON.stringify(pedido, null, 2)], {
        type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `${pedido.Numero_pedido}.json`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);

    alert(`Pedido ${pedido.Numero_pedido} confirmado. Se descargó el archivo del pedido.`);

    carrito = [];
    nombreClienteInput.value = '';
    renderizarCarrito();
    cerrarCarrito();
});

// ===== Formulario "Agregar producto" =====
const btnAgregarProducto = document.getElementById('btn-agregar-producto');
const modalProducto = document.getElementById('modal-producto');
const cerrarModalProductoBtn = document.getElementById('cerrar-modal-producto');
const formProducto = document.getElementById('form-producto');
const panelElectronico = document.getElementById('panel-electronico');
const panelPerecedero = document.getElementById('panel-perecedero');
const radiosCategoria = document.querySelectorAll('input[name="p-categoria"]');
const btnExportar = document.getElementById('btn-exportar');

function abrirModalProducto() {
    formProducto.reset();
    panelElectronico.classList.remove('oculto');
    panelPerecedero.classList.add('oculto');
    modalProducto.classList.remove('oculto');
    document.body.style.overflow = 'hidden';
}

function cerrarModalProducto() {
    modalProducto.classList.add('oculto');
    document.body.style.overflow = '';
}

btnAgregarProducto.addEventListener('click', abrirModalProducto);
cerrarModalProductoBtn.addEventListener('click', cerrarModalProducto);
modalProducto.addEventListener('click', (evento) => {
    if (evento.target === modalProducto) cerrarModalProducto();
});

radiosCategoria.forEach((radio) => {
    radio.addEventListener('change', () => {
        const esElectronico = document.querySelector(
            'input[name="p-categoria"]:checked'
        ).value === 'Electronico';
        panelElectronico.classList.toggle('oculto', !esElectronico);
        panelPerecedero.classList.toggle('oculto', esElectronico);
    });
});

formProducto.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const categoria = document.querySelector(
        'input[name="p-categoria"]:checked'
    ).value;

    const base = {
        Identificador: generarIdentificador(),
        Nombre: document.getElementById('p-nombre').value.trim(),
        Precio_Base: parseFloat(document.getElementById('p-precio').value) || 0,
        Utilidad: parseFloat(document.getElementById('p-utilidad').value) || 0,
        Stock_Actual: parseInt(document.getElementById('p-stock').value, 10) || 0,
        Categoria: categoria,
        _agregadoLocal: true,
    };

    let nuevoProducto;
    if (categoria === 'Electronico') {
        nuevoProducto = {
            ...base,
            $type: 'electornico',
            Meses_Garantia: parseInt(document.getElementById('p-garantia').value, 10) || 0,
            Voltaje: parseFloat(document.getElementById('p-voltaje').value) || 0,
        };
    } else {
        nuevoProducto = {
            ...base,
            $type: 'perecedero',
            Fecha_vencimiento: document.getElementById('p-vencimiento').value || null,
            Temperatura: parseFloat(document.getElementById('p-temperatura').value) || 0,
        };
    }

    if (!nuevoProducto.Nombre) {
        alert('Por favor ingresa el nombre del producto.');
        return;
    }

    productos.push(nuevoProducto);
    guardarProductosLocalmente();
    renderizarProductos();
    cerrarModalProducto();
});

// ===== Exportar el catálogo completo (original + agregados) como JSON =====
btnExportar.addEventListener('click', () => {
    // Quita el marcador interno antes de exportar
    const paraExportar = productos.map(({ _agregadoLocal, ...resto }) => resto);
    const blob = new Blob([JSON.stringify(paraExportar, null, 2)], {
        type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'productos.json';
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
});

// ===== Inicio =====
document.addEventListener('DOMContentLoaded', cargarProductos);
