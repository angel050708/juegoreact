export default function Card({ name, image, onClick }) {
  return (
    <button type="button" className="card" onClick={onClick}>
      <img src={image} alt={name} className="card-image" />
      <span className="card-name">{name}</span>
    </button>
  )
}
