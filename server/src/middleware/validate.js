
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request parameters',
        errors: result.error.flatten()
      });
    }

    req.validatedQuery = result.data;
    next();
  };
}
