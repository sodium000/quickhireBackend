const express = require("express");
const { body, param, query, validationResult } = require("express-validator");

const Job = require("../models/Job");
const Application = require("../models/Application");
const User = require("../models/User");
const { requireAuth, requireAdmin, optionalAuth } = require("../middleware/auth");

const router = express.Router();

function sendValidationError(res, errors) {
  return res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: errors.array(),
  });
}

// GET /api/jobs - list jobs with optional filters
router.get(
  "/",
  [
    query("search").optional().isString(),
    query("location").optional().isString(),
    query("category").optional().isString(),
  ],
  optionalAuth,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors);
    }

    const { search, location, category } = req.query;

    const filter = {};

    if (search) {
      const regex = new RegExp(search, "i");
      filter.$or = [{ title: regex }, { company: regex }];
    }

    if (location) {
      filter.location = new RegExp(location, "i");
    }

    if (category) {
      filter.category = new RegExp(category, "i");
    }

    try {
      const jobs = await Job.find(filter)
        .sort({ created_at: -1 })
        .lean();

      let user = null;
      if (req.user) {
        user = await User.findById(req.user.id).lean();
      }

      const data = jobs.map((job) => ({
        ...job,
        isCollected: user
          ? user.collections.some((id) => id.toString() === job._id.toString())
          : false,
      }));

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error fetching jobs:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch jobs",
      });
    }
  }
);

// GET /api/jobs/collections - get user's collected jobs
router.get("/collections", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("collections");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      data: user.collections,
    });
  } catch (error) {
    console.error("Error fetching collections:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch collections",
    });
  }
});

// GET /api/jobs/:id - single job
router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid job id")],
  optionalAuth,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors);
    }

    try {
      const job = await Job.findById(req.params.id).lean();

      if (!job) {
        return res.status(404).json({
          success: false,
          message: "Job not found",
        });
      }

      const applicationsCount = await Application.countDocuments({
        job: job._id,
      });

      let isCollected = false;
      if (req.user) {
        const user = await User.findById(req.user.id).lean();
        if (user) {
          isCollected = user.collections.some(
            (id) => id.toString() === job._id.toString()
          );
        }
      }

      return res.json({
        success: true,
        data: { ...job, applicationsCount, isCollected },
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error fetching job:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch job",
      });
    }
  }
);

// POST /api/jobs - create job (admin only)
router.post(
  "/",
  [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("company").trim().notEmpty().withMessage("Company is required"),
    body("location").trim().notEmpty().withMessage("Location is required"),
    body("category").trim().notEmpty().withMessage("Category is required"),
    body("description")
      .trim()
      .isLength({ min: 20 })
      .withMessage("Description should be at least 20 characters"),
  ],
  requireAuth,
  requireAdmin,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors);
    }

    try {
      const job = await Job.create(req.body);

      return res.status(201).json({
        success: true,
        message: "Job created successfully",
        data: job,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error creating job:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create job",
      });
    }
  }
);

// DELETE /api/jobs/:id - delete job (admin only)
router.delete(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid job id")],
  requireAuth,
  requireAdmin,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors);
    }

    const { id } = req.params;

    try {
      const job = await Job.findById(id);

      if (!job) {
        return res.status(404).json({
          success: false,
          message: "Job not found",
        });
      }

      await Application.deleteMany({ job: id });
      await User.updateMany({}, { $pull: { collections: id } });
      await job.deleteOne();

      return res.json({
        success: true,
        message: "Job deleted successfully",
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error deleting job:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to delete job",
      });
    }
  }
);



// POST /api/jobs/:id/collect - toggle collection status
router.post(
  "/:id/collect",
  [param("id").isMongoId().withMessage("Invalid job id")],
  requireAuth,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors);
    }

    const jobId = req.params.id;
    const userId = req.user.id;

    try {
      const job = await Job.findById(jobId);
      if (!job) {
        return res.status(404).json({
          success: false,
          message: "Job not found",
        });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      const isCollected = user.collections.includes(jobId);

      if (isCollected) {
        // Remove from collection
        user.collections = user.collections.filter(
          (id) => id.toString() !== jobId
        );
      } else {
        // Add to collection
        user.collections.push(jobId);
      }

      await user.save();

      return res.json({
        success: true,
        message: isCollected
          ? "Removed from collection"
          : "Added to collection",
        isCollected: !isCollected,
      });
    } catch (error) {
      console.error("Error toggling collection:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update collection",
      });
    }
  }
);

module.exports = router;

