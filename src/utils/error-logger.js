const winston = require("winston");
require("winston-daily-rotate-file");

const dashLog = new winston.transports.DailyRotateFile({
  filename: "./logs/error-%DATE%.log",
  datePattern: "YYYY-MM-DD",
  zippedArchive: true,
  maxSize: "20m",
  maxFiles: "15d",
});

const dash = winston.createLogger({
  transports: [
    dashLog,
    new winston.transports.Console({
      colorize: true,
    }),
  ],
});

function errorLog(error, request) {
  const errorString = `Error : ${error}, Request-url : ${
    request.getUrl
  }, Request-method : ${request.method}, Request-body : ${JSON.stringify(
    request.body
  )}, Request-params : ${JSON.stringify(
    request.params
  )}, Request-headers : ${JSON.stringify(request.headers)}`;

  return dash.error(errorString);
}

module.exports = {
  errorLogger: dash,
  errorLog: errorLog,
};
