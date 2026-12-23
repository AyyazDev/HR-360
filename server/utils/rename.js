import Department from "../Models/DepartmentModel.js";
import { Event } from "../Models/EventModel.js";
import Task from "../Models/TaskModel.js";

// Names are copied onto tasks, events and departments, so a rename has to reach them too.
export const renameEverywhere = (userId, oldName, name) =>
  Promise.all([
    Task.updateMany({ createdBy: userId }, { creatorName: name }),
    Task.updateMany({ assignee: userId }, { assigneeName: name }),
    Task.updateMany({ "comments.by": userId }, { $set: { "comments.$[c].name": name } }, { arrayFilters: [{ "c.by": userId }] }),
    Event.updateMany({ createdBy: userId }, { createdByName: name }),
    Department.updateMany({ head: oldName }, { head: name }),
  ]);
