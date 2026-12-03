import client from "./client";

export async function fetchAccounts(role, signal) {
  const { data } = await client.get("/users", { params: { role }, signal });
  return data.items;
}

export function fetchStudents(signal) {
  return fetchAccounts("student", signal);
}

export function fetchLibrarians(signal) {
  return fetchAccounts("librarian", signal);
}

export async function registerAccount(role, values) {
  const { data } = await client.post("/users", { ...values, role });
  return data;
}

export async function updateAccount(role, id, values) {
  const { data } = await client.patch("/users/" + encodeURIComponent(id), values, { params: { role } });
  return data.item;
}

export async function deleteAccount(role, id) {
  await client.delete("/users/" + encodeURIComponent(id), { params: { role } });
}
