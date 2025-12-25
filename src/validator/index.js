const { Joi } = require("express-validation");

module.exports = {
  defaultStructure: { context: true, keyByField: true },
  defaultJoiStructure: { abortEarly: false },
  basicHeader: Joi.object({
    "content-type": Joi.string().required().valid("application/json"),
    // .valid('application/x-www-form-urlencoded')
    // .valid(Joi.in('multipart/form-data'))
  }).unknown(),
};
