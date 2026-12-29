const PLACEHOLDER = '/product_placeholder.png';

const ProductImage = ({ product, className }) => (
    <img
        src={product.image || PLACEHOLDER}
        alt=""
        className={className}
        onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
    />
);

export default ProductImage;
