export function storedFields(aggregate) {
  // Public projections keep their tuple indices when a class has private slots.
  return aggregate.privateFields ? [...aggregate.fields, ...aggregate.privateFields] : aggregate.fields;
}
