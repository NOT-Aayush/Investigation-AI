const errorHandler = (error, req, res, next) => {
    console.error(error.stack || error);

    const status = error.status || error.statusCode || 500;
    const isProd = process.env.NODE_ENV === "production";

    res.status(status).json({
        status,
        message: error.expose || !isProd
            ? error.message || "Something went wrong"
            : "Something went wrong",
    });
};

export default errorHandler;
