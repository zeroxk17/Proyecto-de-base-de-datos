"""
Calcula estadisticos descriptivos de las mediciones de latencia y genera
graficas comparativas entre el Modelo A y el Modelo B.

Uso: python estadisticos.py
"""

import os
import pandas as pd
import matplotlib.pyplot as plt

RUTA_BASE = os.path.dirname(os.path.abspath(__file__))
RUTA_MEDICIONES = os.path.join(RUTA_BASE, 'resultados', 'mediciones.csv')
RUTA_ESTADISTICOS = os.path.join(RUTA_BASE, 'resultados', 'estadisticos.csv')

ENDPOINTS_ORDEN = ['R1', 'R2', 'R3', 'R4', 'R5', 'W1', 'W2', 'W3', 'W4', 'W5']
VOLUMENES = [1000, 10000, 100000]


def calcular_estadisticos(df):
    """Agrupa por modelo, volumen y endpoint, y calcula los estadisticos descriptivos."""
    grupos = df.groupby(['modelo', 'volumen', 'endpoint'])['latencia_ms']

    estadisticos = grupos.agg(
        media='mean',
        mediana='median',
        desv_std='std',
        minimo='min',
        maximo='max',
        p95=lambda serie: serie.quantile(0.95)
    ).reset_index()

    estadisticos['coef_variacion'] = estadisticos['desv_std'] / estadisticos['media']

    return estadisticos


def generar_grafica(df, volumen):
    """Genera una grafica de barras comparando Modelo A vs Modelo B para un volumen dado."""
    datos_volumen = df[df['volumen'] == volumen]

    pivote = datos_volumen.pivot(index='endpoint', columns='modelo', values='media')
    pivote = pivote.reindex(ENDPOINTS_ORDEN)

    ax = pivote.plot(kind='bar', figsize=(12, 6))
    ax.set_title(f'Latencia media por endpoint - Volumen {volumen}')
    ax.set_xlabel('Endpoint')
    ax.set_ylabel('Latencia media (ms)')
    ax.legend(title='Modelo')
    plt.xticks(rotation=0)
    plt.tight_layout()

    ruta_grafica = os.path.join(RUTA_BASE, 'resultados', f'grafica_{volumen}.png')
    plt.savefig(ruta_grafica)
    plt.close()
    print(f'Grafica guardada en {ruta_grafica}')


def main():
    print(f'Leyendo mediciones desde {RUTA_MEDICIONES}...')
    df = pd.read_csv(RUTA_MEDICIONES)

    print('Calculando estadisticos...')
    estadisticos = calcular_estadisticos(df)

    estadisticos.to_csv(RUTA_ESTADISTICOS, index=False)
    print(f'Estadisticos guardados en {RUTA_ESTADISTICOS}')

    for volumen in VOLUMENES:
        generar_grafica(estadisticos, volumen)


if __name__ == '__main__':
    main()
