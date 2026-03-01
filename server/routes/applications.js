const express = require("express");
const { body, validationResult } = require("express-validator");

const Application = require("../models/Application");
const Job = require("../models/Job");
const { requireAuth, requireAdmin, optionalAuth } = require("../middleware/auth");

const router = express.Router();

// GET /api/applications - list all applications (admin only)
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const applications = await Application.find()
      .populate("job")
      .sort({ created_at: -1 })
      .lean();

    return res.json({
      success: true,
      data: applications,
    });
  } catch (error) {
    console.error("Error fetching applications:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch applications",
    });
  }
});

function sendValidationError(res, errors) {
  return res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: errors.array(),
  });
}

// POST /api/applications - submit application
router.post(
  "/",
  [
    body("jobId")
      .isMongoId()
      .withMessage("Valid jobId is required")
      .bail()
      .custom(async (jobId) => {
        const exists = await Job.exists({ _id: jobId });
        if (!exists) {
          throw new Error("Job not found for the provided jobId");
        }
        return true;
      }),
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email")
      .trim()
      .isEmail()
      .withMessage("Valid email address is required"),
    body("resume_link")
      .trim()
      .isURL({ require_protocol: true })
      .withMessage("Resume link must be a valid URL including protocol"),
    body("cover_note")
      .trim()
      .isLength({ min: 10 })
      .withMessage("Cover note should be at least 10 characters"),
  ],
  optionalAuth,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors);
    }

    const { jobId, name, email, resume_link, cover_note } = req.body;
    const userId = req.user ? req.user.id : null;

    try {
      const application = await Application.create({
        job: jobId,
        user: userId,
        name,
        email,
        resume_link,
        cover_note,
      });

      return res.status(201).json({
        success: true,
        message: "Application submitted successfully",
        data: application,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error creating application:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to submit application",
      });
    }
  }
);

// GET /api/applications/me - user's own applications
router.get("/me", requireAuth, async (req, res) => {
  try {
    const applications = await Application.find({ user: req.user.id })
      .populate("job")
      .sort({ created_at: -1 });

    return res.json({
      success: true,
      data: applications,
    });
  } catch (error) {
    console.error("Error fetching user applications:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch your applications",
    });
  }
});

module.exports = router;
