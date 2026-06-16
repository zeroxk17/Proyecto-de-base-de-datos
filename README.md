# Medicion de Latencia MongoDB - Sistema de Gestion de Eventos y Boletos

Proyecto que mide y compara la latencia de dos modelos de datos en MongoDB
para un Sistema de Gestion de Eventos y Boletos:

- **Modelo A (normalizado)**: colecciones separadas para clientes, eventos,
  tickets, ordenes y asistentes, con referencias entre documentos.
- **Modelo B (desnormalizado)**: fechas y tickets embebidos dentro del
  evento, snapshots de cliente dentro de las ordenes, y datos desnormalizados
  en asistentes e inventario.

## 1. Requisitos previos

- [Node.js](https://nodejs.org/) v24 o superior
- [Python](https://www.python.org/) 3.10 o superior
- Una cuenta y cluster de [MongoDB Atlas](https://www.mongodb.com/atlas)

## 2. Configurar el archivo `.env`

En la raiz del proyecto encontraras un archivo `.env` con el siguiente
contenido:

```
MONGO_URI_A=
MONGO_URI_B=
PORT=3000
```

Como MongoDB Atlas (capa gratuita) solo permite un cluster por cuenta, el
Modelo A y el Modelo B viven en **clusters distintos**. Completa cada
variable con la cadena de conexion correspondiente, por ejemplo:

```
MONGO_URI_A=mongodb+srv://usuario:password@cluster-a.mongodb.net/medicion_modelo_a
MONGO_URI_B=mongodb+srv://usuario:password@cluster-b.mongodb.net/medicion_modelo_b
```

El proyecto abre dos conexiones de Mongoose independientes (una por cluster)
y cada modelo solo opera sobre su propia conexion.

## 3. Instalar dependencias

### Dependencias de Node.js

```bash
npm install
```

### Dependencias de Python

```bash
pip install -r requirements.txt
```

## 4. Ejecutar la medicion completa

El script `medir.js` se encarga de:

1. Ejecutar los seeds de ambos modelos para los volumenes `1000`, `10000` y
   `100000`.
2. Ejecutar 35 iteraciones de cada uno de los 10 endpoints (R1-R5, W1-W5)
   para cada modelo y volumen.
3. Guardar los resultados en `resultados/mediciones.csv`.

```bash
node src/medicion/medir.js
```

> Nota: este proceso puede tardar varios minutos, especialmente con el
> volumen de 100000 documentos.

Tambien puedes ejecutar los seeds de forma individual:

```bash
node src/seed/seed_a.js 1000
node src/seed/seed_b.js 1000
```

## 5. Generar los estadisticos y graficas

Una vez generado `resultados/mediciones.csv`, ejecuta:

```bash
python estadisticos.py
```

## 6. Archivos generados en `/resultados`

- **`mediciones.csv`**: medicion cruda de latencia. Columnas: `modelo`,
  `volumen`, `endpoint`, `iteracion`, `latencia_ms`.
- **`estadisticos.csv`**: estadisticos agregados por `modelo`, `volumen` y
  `endpoint`. Columnas: `media`, `mediana`, `desv_std`, `minimo`, `maximo`,
  `p95`, `coef_variacion`.
- **`grafica_1000.png`**, **`grafica_10000.png`**, **`grafica_100000.png`**:
  graficas de barras que comparan la latencia media de cada endpoint
  (R1-R5, W1-W5) entre el Modelo A y el Modelo B, una grafica por volumen.

## 7. Estructura del proyecto

```
medicion-latencia-mongodb/
├── src/
│   ├── config/
│   │   └── db.js          # Conexion a MongoDB
│   ├── models/
│   │   ├── modeloA/        # Cliente, Evento, Ticket, Orden, Asistente
│   │   └── modeloB/         # Cliente, Evento, Orden, Asistente, Inventario
│   ├── seed/
│   │   ├── seed_a.js
│   │   └── seed_b.js
│   └── medicion/
│       └── medir.js
├── resultados/              # CSVs y graficas generadas
├── estadisticos.py
├── .env
├── package.json
└── README.md
```

## 8. Endpoints medidos

| Codigo | Operacion |
| --- | --- |
| R1 | Listar eventos (campos basicos) |
| R2 | Detalle de evento + tickets/inventario |
| R3 | Tickets/inventario disponibles de un evento |
| R4 | Ordenes de un evento (con/sin populate) |
| R5 | Asistentes de una fecha (con/sin populate) |
| W1 | Crear cliente |
| W2 | Crear evento (con tickets) |
| W3 | Crear orden |
| W4 | Actualizar disponibilidad de ticket/inventario |
| W5 | Crear asistente (check-in) |
