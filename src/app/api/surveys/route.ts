import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export interface SurveyItem {
  id: string;
  title: string;
  category: "MANDATORY" | "DRIVE_FEEDBACK" | "INSTITUTIONAL";
  companyName?: string;
  status: "ACTIVE" | "CLOSED";
  deadline: string;
  questionsCount: number;
  description: string;
  createdAt: string;
  responsesCount: number;
  averageRating: number;
  responses: Array<{
    id: string;
    studentName: string;
    studentRollNo: string;
    ratings: Record<number, number>;
    feedback: string;
    submittedAt: string;
  }>;
}

// Helper to calculate genuine average rating from responses
function calculateGenuineAverageRating(responses: SurveyItem["responses"]): number {
  if (!responses || responses.length === 0) return 0;
  const allRatings: number[] = [];
  responses.forEach((r) => {
    Object.values(r.ratings || {}).forEach((val) => {
      const num = Number(val);
      if (!isNaN(num) && num > 0) {
        allRatings.push(num);
      }
    });
  });
  if (allRatings.length === 0) return 0;
  return Number((allRatings.reduce((sum, val) => sum + val, 0) / allRatings.length).toFixed(1));
}

let surveysStore: SurveyItem[] = [];

// GET /api/surveys - List all surveys with genuine calculated metrics
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const status = searchParams.get("status");

    // Ensure all averageRatings in the store reflect genuine response data
    surveysStore.forEach((s) => {
      s.averageRating = calculateGenuineAverageRating(s.responses);
      s.responsesCount = s.responses.length;
    });

    let items = [...surveysStore];
    if (category && category !== "ALL") {
      items = items.filter((s) => s.category === category);
    }
    if (status && status !== "ALL") {
      items = items.filter((s) => s.status === status);
    }

    return NextResponse.json({ success: true, data: items });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/surveys - Placement Officer creates a new survey, OR Student submits responses
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Mode A: Student response submission
    if (body.action === "SUBMIT_RESPONSE") {
      const { surveyId, studentName, studentRollNo, ratings, feedback } = body;
      const survey = surveysStore.find((s) => s.id === surveyId);
      if (!survey) {
        return NextResponse.json({ success: false, error: "Survey not found." }, { status: 404 });
      }

      const newResponse = {
        id: `resp_${Date.now()}`,
        studentName: studentName || "Anonymous Candidate",
        studentRollNo: studentRollNo || "N/A",
        ratings: ratings || { 1: 5 },
        feedback: feedback || "",
        submittedAt: new Date().toISOString(),
      };

      survey.responses.unshift(newResponse);
      survey.responsesCount = survey.responses.length;
      survey.averageRating = calculateGenuineAverageRating(survey.responses);

      return NextResponse.json({
        success: true,
        message: "Survey response submitted successfully! Thank you for your feedback.",
        averageRating: survey.averageRating,
      });
    }

    // Mode B: Placement Officer creates new survey form
    const {
      title,
      category = "DRIVE_FEEDBACK",
      companyName,
      deadline = "30 Nov 2026",
      questionsCount = 4,
      description,
    } = body;

    if (!title || !description) {
      return NextResponse.json(
        { success: false, error: "Title and description are required." },
        { status: 400 }
      );
    }

    const newSurvey: SurveyItem = {
      id: `surv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title,
      category,
      companyName,
      status: "ACTIVE",
      deadline,
      questionsCount: parseInt(questionsCount) || 3,
      description,
      createdAt: new Date().toISOString(),
      responsesCount: 0,
      averageRating: 0,
      responses: [],
    };

    surveysStore.unshift(newSurvey);

    return NextResponse.json(
      {
        success: true,
        message: "New student feedback survey published successfully!",
        data: newSurvey,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/surveys - Placement Officer edits survey or toggles status (ACTIVE / CLOSED)
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, title, description, deadline, status, category, companyName } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Survey ID is required." }, { status: 400 });
    }

    const index = surveysStore.findIndex((s) => s.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, error: "Survey not found." }, { status: 404 });
    }

    surveysStore[index] = {
      ...surveysStore[index],
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(deadline !== undefined && { deadline }),
      ...(status !== undefined && { status }),
      ...(category !== undefined && { category }),
      ...(companyName !== undefined && { companyName }),
    };

    return NextResponse.json({
      success: true,
      message: "Survey updated successfully.",
      data: surveysStore[index],
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/surveys - Placement Officer deletes a survey
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Survey ID is required." }, { status: 400 });
    }

    surveysStore = surveysStore.filter((s) => s.id !== id);

    return NextResponse.json({
      success: true,
      message: "Survey deleted successfully.",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
