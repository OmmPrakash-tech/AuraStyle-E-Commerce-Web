import { useDialog } from "../../hooks/useDialog";
import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { useStore } from "../../hooks/useStore";
import { formatPrice } from "../../utils/format";
import { X, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "../Common/Button";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckoutSuccess: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onCheckoutSuccess,
}) => {
  const dialogRef = useDialog(isOpen, onClose);
  const { cart, updateCartQuantity, removeFromCart, clearCart, showToast } =
    useStore();

  const totalPrice = cart.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0,
  );

  const handleCheckout = () => {
    if (cart.length === 0) return;
    onClose();
    useStore.getState().setActivePage("checkout");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop blur overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-label="Close dialog"
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-[80]"
          />

          {/* Checkout slideout drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 220 }}
            className="fixed right-0 top-0 bottom-0 max-w-md w-full bg-white/95 dark:bg-neutral-950/95 border-l border-neutral-200 dark:border-neutral-900 shadow-2xl z-[90] flex flex-col backdrop-blur-xl"
            id="cart-drawer"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
          >
            {/* Header */}
            <div className="p-6 border-b border-neutral-150 dark:border-neutral-900 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-5 h-5 text-neutral-850 dark:text-neutral-200" />
                <h2 className="text-lg font-sans font-medium tracking-wider uppercase text-neutral-900 dark:text-neutral-100">
                  Dressing Room
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close dialog"
                className="p-2 -mr-2 rounded-full text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                  <ShoppingBag className="w-12 h-12 text-neutral-300 dark:text-neutral-800 stroke-[1.2]" />
                  <div>
                    <h3 className="text-sm font-sans font-medium uppercase tracking-widest text-neutral-700 dark:text-neutral-300">
                      Your bag is vacant
                    </h3>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-2 max-w-[240px]">
                      Add luxury garments and accessories from our collections
                      to curate your look.
                    </p>
                  </div>
                </div>
              ) : (
                cart.map((item, index) => (
                  <motion.div
                    key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}`}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex gap-4 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-100 dark:border-neutral-900/60"
                  >
                    {/* Thumbnail image */}
                    <div className="w-20 h-24 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-900 flex-shrink-0">
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-full h-full object-cover object-top"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Details and controls */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between">
                          <h4 className="text-xs font-mono uppercase text-neutral-400">
                            {item.product.brand}
                          </h4>
                          <button
                            onClick={() =>
                              removeFromCart(
                                item.product.id,
                                item.selectedSize,
                                item.selectedColor,
                              )
                            }
                            className="text-neutral-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash2
                              aria-label="Remove item"
                              className="w-3.5 h-3.5"
                            />
                          </button>
                        </div>
                        <h3 className="text-sm font-sans font-medium text-neutral-900 dark:text-neutral-100 line-clamp-1">
                          {item.product.name}
                        </h3>
                        <div className="flex gap-3 mt-1.5 text-xs text-neutral-500">
                          {item.selectedSize && (
                            <span>
                              Size:{" "}
                              <strong className="text-neutral-700 dark:text-neutral-300">
                                {item.selectedSize}
                              </strong>
                            </span>
                          )}
                          {item.selectedColor && (
                            <span className="flex items-center gap-1">
                              Color:
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-neutral-300 dark:border-neutral-700 inline-block"
                                style={{ backgroundColor: item.selectedColor }}
                              />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Quantity adjusting and pricing */}
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center border border-neutral-200 dark:border-neutral-800 rounded-md bg-white dark:bg-neutral-950">
                          <button
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              updateCartQuantity(
                                item.product.id,
                                item.quantity - 1,
                                item.selectedSize,
                                item.selectedColor,
                              )
                            }
                            className="p-1 px-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                          >
                            <Minus
                              aria-label="Decrease quantity"
                              className="w-3 h-3"
                            />
                          </button>
                          <span className="text-xs px-2 font-mono font-medium text-neutral-800 dark:text-neutral-200">
                            {item.quantity}
                          </span>
                          <button
                            disabled={
                              cart
                                .filter((i) => i.product.id === item.product.id)
                                .reduce((sum, i) => sum + i.quantity, 0) >=
                              item.product.stock
                            }
                            onClick={() =>
                              updateCartQuantity(
                                item.product.id,
                                item.quantity + 1,
                                item.selectedSize,
                                item.selectedColor,
                              )
                            }
                            className="p-1 px-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                          >
                            <Plus
                              aria-label="Increase quantity"
                              className="w-3 h-3"
                            />
                          </button>
                        </div>
                        <span className="text-sm font-mono text-neutral-900 dark:text-neutral-100 font-medium">
                          {formatPrice(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer summary and pay actions */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-neutral-150 dark:border-neutral-900 bg-neutral-50/50 dark:bg-neutral-950/50 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-neutral-500">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatPrice(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-neutral-500">
                    <span>Shipping</span>
                    <span className="font-mono text-emerald-500">
                      Calculated at checkout
                    </span>
                  </div>
                  <div className="h-px bg-neutral-200 dark:bg-neutral-800 my-2" />
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm font-sans font-medium uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                      Total Estimate
                    </span>
                    <span className="text-lg font-mono font-bold text-neutral-900 dark:text-white">
                      {formatPrice(totalPrice)}
                    </span>
                  </div>
                </div>

                <Button
                  variant="primary"
                  className="w-full mt-2"
                  onClick={handleCheckout}
                >
                  Secure Checkout
                </Button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
