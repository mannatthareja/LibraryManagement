require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const port = Number(process.env.PORT) || 3000;

async function startServer() {
  await connectDB();

  app.listen(port, () => {
    console.info(`LibBrigade API listening on port ${port}.`);
  });
}

startServer().catch((error) => {
  console.error(`Unable to start LibBrigade API: ${error.message}`);
  process.exitCode = 1;
});
