const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Not found - ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let status = res.statusCode === 200 ? err.status || 500 : res.statusCode;
  let message = err.message;

  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)
      .map((e) =>
        e.name === "CastError" ? `${e.path} has an invalid value` : e.message
      )
      .join(". ");
  } else if (err.name === "CastError") {
    status = 400;
    message = `${err.path} has an invalid value`;
  } else if (err.code === 11000) {
    status = 400;
    message = `This ${Object.keys(err.keyValue || {})[0] || "value"} is already in use`;
  } else if (err.type === "entity.parse.failed") {
    message = "The request body is not valid JSON";
  }

  if (status >= 500) {
    console.error(err);
    message = "Something went wrong on the server. Please try again.";
  }
  res.status(status).json({ message });
};

export { notFound, errorHandler };
