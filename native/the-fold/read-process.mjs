// moved to Panini (reader/the-fold/read-process.mjs): this path stays until nothing imports it. Panini must be checked out beside this repo.
export * from "../../../Panini/reader/the-fold/read-process.mjs";
// named too: holon.json declares this file as the door, and pharos (ONE-DOOR) reads its text for that name; a blanket re-export does not show it
export { readToWeft } from "../../../Panini/reader/the-fold/read-process.mjs";
