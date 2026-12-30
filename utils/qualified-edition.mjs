// The L3MS maintainer records a pass after reviewing the quality gate.
// Binding the attestation to this measurement prevents reuse after a profile change.
export function qualifiedEdition(model, previous, generatedAt, read) {
  const gate = model.cardQualification;
  const edition = gate?.date;
  if (
    !previous ||
    !gate ||
    gate.passed !== true ||
    !/^\d{4}-\d{2}-\d{2}$/.test(edition) ||
    edition <= previous.edition ||
    edition > generatedAt ||
    !model.profileSignature ||
    gate.profileSignature !== model.profileSignature ||
    !Number.isFinite(model.tps) ||
    gate.tps !== model.tps ||
    model.tps <= previous.tps
  )
    return false;
  if (
    !/^logs\/results\/[\w.-]+\/README\.md$/.test(gate.report) ||
    !read(gate.report).trim()
  )
    throw Error("Missing qualification report for " + model.id);
  return true;
}
