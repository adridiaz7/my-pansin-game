/**
 * Productos y recetas (GDD §6.5). Son datos: cambiar una receta es cambiar una línea de aquí.
 * Los microjuegos no conocen este archivo más allá de `ProductId`: saben qué preparan, pero no qué
 * paso va antes o después.
 */

/** Lo que puede pedir un cliente. */
export const PRODUCT_IDS = [
  'pan_rebanadas',
  'barra',
  'magdalena',
  'tarta',
  'torre_profiteroles',
  'cafe',
  'caja_rosquillas',
  'brocheta',
] as const;
export type ProductId = (typeof PRODUCT_IDS)[number];

/** Un paso de una receta: el `id` del microjuego que lo resuelve. */
export type RecipeStep =
  | 'amasar'
  | 'hornear'
  | 'cortar'
  | 'decorar'
  | 'equilibrar'
  | 'servir'
  | 'espolvorear'
  | 'empaquetar'
  | 'ensartar';

/** Pasos de cada producto, en orden. */
export const RECIPES: Readonly<Record<ProductId, readonly RecipeStep[]>> = {
  pan_rebanadas: ['cortar'],
  barra: ['amasar', 'hornear'],
  magdalena: ['hornear', 'decorar'],
  tarta: ['amasar', 'hornear', 'decorar'],
  torre_profiteroles: ['equilibrar', 'decorar'],
  cafe: ['servir'],
  caja_rosquillas: ['espolvorear', 'empaquetar'],
  brocheta: ['ensartar'],
};
