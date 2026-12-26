
import { db } from "../../config/db.js";
import { ACTIVITY_STATUS } from "../activities/activity.model.js";

export const getStatistics = async () => {
  const studentsCollection = db.collection("students");
  const teachersCollection = db.collection("teachers");
  const activitiesCollection = db.collection("activities");

  const [totalStudents, totalTeachers, totalActivities] =
    await Promise.all([
      studentsCollection.countDocuments({}),
      teachersCollection.countDocuments({}),
      activitiesCollection.countDocuments({
        status: ACTIVITY_STATUS.PUBLISHED,
      }),
    ]);

  return {
    totalStudents,
    totalTeachers,
    totalActivities,
  };
};
