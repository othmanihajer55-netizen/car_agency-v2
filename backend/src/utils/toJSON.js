// Shapes documents for the API: `id` instead of `_id`, and no internal fields.
function transform(_doc, ret) {
  ret.id = ret._id.toString();
  delete ret._id;
  delete ret.__v;
  delete ret.passwordHash;
  return ret;
}

module.exports = { transform };
