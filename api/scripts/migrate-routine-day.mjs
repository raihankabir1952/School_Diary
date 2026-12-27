// Idempotent migration for the Class Routine weekday field and indexes.
//
// Usage (from the api/ folder):
//   node scripts/migrate-routine-day.mjs

import { connectDB, client } from "../src/config/db.js";
import { ensureRoutineSchema } from "../src/modules/routines/routine.model.js";

const migrate = async () => {
    try {
        await connectDB();

        const result = await ensureRoutineSchema();

        console.log("Routine weekday/index migration completed.");
        console.log(
            `Legacy-only migrated: ${result.migratedLegacyOnly}, both-fields normalized: ${result.normalizedBothFields}, indexes rebuilt: ${result.droppedLegacyIndexes.length}`
        );
    } catch (error) {
        console.error("Routine migration failed:", error.message);
        process.exitCode = 1;
    } finally {
        await client.close().catch(() => {});
    }
};

await migrate();
