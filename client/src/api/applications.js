import client from './client.js';

// Thin wrappers around the API. Each returns the Axios promise, so callers use try/catch
// and turn failures into messages with describeError().

export const listApplications = () => client.get('/applications');
export const getApplication = (id) => client.get(`/applications/${id}`);
export const createApplication = (payload) => client.post('/applications', payload);
export const updateApplication = (id, payload) => client.put(`/applications/${id}`, payload);
export const deleteApplication = (id) => client.delete(`/applications/${id}`);

// Stage changes only ever go through these two (never through updateApplication).
export const changeStage = (id, stage, changedAt) =>
  client.patch(`/applications/${id}/stage`, changedAt ? { stage, changedAt } : { stage });
export const undoStage = (id, expectedStage) =>
  client.post(`/applications/${id}/stage/undo`, expectedStage ? { expectedStage } : {});
