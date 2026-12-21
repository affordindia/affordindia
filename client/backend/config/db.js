import mongoose from "mongoose";

export const connectDB = async () => {
    const uri = process.env.MONGODB_URI;

    mongoose.connection.on("connected", () => console.log("[DB] connected"));
    mongoose.connection.on("disconnected", () =>
        console.error("[DB] disconnected")
    );
    mongoose.connection.on("error", (err) =>
        console.error("[DB] connection error:", err.message)
    );

    if (!uri) {
        console.error("[DB] MONGODB_URI is not set - cannot connect to database");
        return;
    }

    // Log the host only (never the username/password) to help diagnose config issues.
    const afterScheme = uri.replace(/^mongodb(\+srv)?:\/\//, "");
    const host = afterScheme
        .slice(afterScheme.lastIndexOf("@") + 1)
        .split(/[/?]/)[0];
    console.log(`[DB] connecting to host: ${host}`);

    try {
        await mongoose.connect(`${uri}/AffordIndia`, {
            serverSelectionTimeoutMS: 15000,
        });
    } catch (error) {
        console.error(`[DB] FAILED to connect: ${error.name}: ${error.message}`);
        if (error.reason) console.error("[DB] reason:", error.reason);
    }
};
