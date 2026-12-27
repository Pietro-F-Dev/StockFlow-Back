import { Product } from '../models/Product';
import { StockMovement } from '../models/StockMovement';
import { AppError } from '../middlewares/errorHandler';
import { withTransaction } from '../utils/withTransaction';
import type { UpdateProductInput } from '../schemas/product.schema';

const QUANTITY_EDIT_REASON = 'Quantidade alterada em Produtos';

/**
 * Updates a product. When the quantity changes, the difference is logged as an
 * adjustment in the same transaction, so the stock history always explains the number.
 */
export async function updateProduct(productId: string, userId: string, input: UpdateProductInput) {
  if (input.sku) {
    const conflict = await Product.findOne({ sku: input.sku, _id: { $ne: productId } });
    if (conflict) throw new AppError(409, 'SKU_CONFLICT', 'A product with this SKU already exists');
  }

  return withTransaction(async (session) => {
    // The previous version comes from the update itself, so the difference is exact
    // even if a sale happens at the same moment.
    const before = await Product.findByIdAndUpdate(productId, input, {
      returnDocument: 'before',
      runValidators: true,
      session,
    });
    if (!before) throw new AppError(404, 'NOT_FOUND', 'Product not found');

    const difference = input.quantity === undefined ? 0 : input.quantity - before.quantity;
    if (difference !== 0) {
      await StockMovement.create(
        [{ productId: before._id, type: 'adjustment', qty: difference, reason: QUANTITY_EDIT_REASON, userId }],
        { session },
      );
    }
    return Product.findById(productId).session(session);
  });
}
