"use client";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import ImagePreviewer from "@/components/ImagePreviewer";
import NCImageUploader from "@/components/NCImageUploader";
import { useState, useEffect, useCallback } from "react";

// Mock Data
const mockManagers = [
  { id: "ENG001", name: "Alice Johnson", department: "Engineering" },
  { id: "ENG002", name: "Tanvir Ahamed", department: "Engineering" },
  { id: "ENG003", name: "Lisa Wong", department: "Engineering" },
  { id: "MKT001", name: "Sarah Kim", department: "Marketing" },
  { id: "MKT002", name: "John Patel", department: "Marketing" },
  { id: "MKT003", name: "Nina Roy", department: "Marketing" },
  { id: "SAL001", name: "David Lee", department: "Sales" },
  { id: "SAL002", name: "Maria Gomez", department: "Sales" },
  { id: "SAL003", name: "Rahul Sinha", department: "Sales" },
  { id: "HR001", name: "Emma Brown", department: "HR" },
  { id: "HR002", name: "Hasan Chowdhury", department: "HR" },
  { id: "FIN001", name: "Olivia Green", department: "Finance" },
  { id: "FIN002", name: "Jake Turner", department: "Finance" },
  { id: "FIN003", name: "Nadia Rahman", department: "Finance" },
];

const skillsByDepartment = {
  Engineering: ["JavaScript", "TypeScript", "React", "Node.js", "GraphQL", "Docker", "CI/CD", "Microservices", "Unit Testing"],
  Marketing: [
    "SEO",
    "Content Writing",
    "Google Ads",
    "Social Media Marketing",
    "Email Marketing",
    "Brand Management",
    "Copywriting",
    "Video Editing",
  ],
  Sales: [
    "CRM Software",
    "Lead Generation",
    "Cold Calling",
    "Upselling",
    "Negotiation",
    "Client Relationship Management",
    "B2B Sales",
    "Territory Management",
  ],
  HR: ["Recruitment", "Onboarding", "Conflict Resolution", "Payroll Management", "Compliance", "Employee Training", "Performance Review"],
  Finance: [
    "Budgeting",
    "Financial Analysis",
    "Accounting",
    "Bookkeeping",
    "Payroll Processing",
    "Tax Compliance",
    "Expense Reporting",
    "Cash Flow Management",
  ],
};

const relationshipOptions = ["Parent", "Sibling", "Spouse", "Friend", "Relative", "Other"];

// Helper functions
const calculateAge = (dateString: string) => {
  const dob = new Date(dateString);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

const isWeekend = (dateString: string) => {
  const date = new Date(dateString);
  const day = date.getDay();
  return day === 5 || day === 6; // Friday or Saturday
};

// Zod Schemas for each step
const personalInfoSchema = z.object({
  name: z
    .string()
    .min(1, "Full Name is required")
    .refine((val) => val.trim().split(/\s+/).length >= 2, {
      message: "Full Name must have at least 2 words",
    }),
  email: z.string().min(1, "Email is required").email("Invalid email address"),
  phone: z
    .string()
    .min(1, "Phone Number is required")
    .regex(/^\+\d{1,3}-\d{3}-\d{3}-\d{4}$/, "Phone Number must be like +1-123-456-7890"),
  dob: z
    .string()
    .min(1, "Date of Birth is required")
    .refine(
      (val) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
        return calculateAge(val) >= 18;
      },
      { message: "You must be at least 18 years old" }
    ),
  profilePicture: z
    .any()
    .optional()
    .refine(
      (file) => {
        if (!file) return true;
        if (!(file instanceof File)) return false;
        const validTypes = ["image/jpeg", "image/png"];
        return validTypes.includes(file.type) && file.size <= 2 * 1024 * 1024;
      },
      { message: "Profile picture must be JPG/PNG and less than 2MB" }
    ),
});

const jobDetailsSchema = z
  .object({
    department: z.enum(["Engineering", "Marketing", "Sales", "HR", "Finance"]),
    positionTitle: z.string().min(3, "Position Title must be at least 3 characters"),
    startDate: z.string().refine((val) => {
      const date = new Date(val);
      const today = new Date();
      const maxDate = new Date();
      maxDate.setDate(today.getDate() + 90);
      return date >= today && date <= maxDate;
    }, "Start Date must not be in the past and within 90 days"),
    jobType: z.enum(["Full-time", "Part-time", "Contract"]),
    salary: z.number().min(1, "Salary is required"),
    manager: z.string().min(1, "Manager is required"),
  })
  .refine(
    (data) => {
      // Weekend validation for HR/Finance
      if ((data.department === "HR" || data.department === "Finance") && isWeekend(data.startDate)) {
        return false;
      }
      return true;
    },
    {
      message: "HR and Finance departments cannot start on weekends",
      path: ["startDate"],
    }
  )
  .refine(
    (data) => {
      // Salary validation based on job type
      if (data.jobType === "Full-time") {
        return data.salary >= 30000 && data.salary <= 200000;
      } else if (data.jobType === "Contract") {
        return data.salary >= 50 && data.salary <= 150;
      }
      return true;
    },
    {
      message: "Invalid salary range for selected job type",
      path: ["salary"],
    }
  );

const skillsSchema = z.object({
  primarySkills: z.array(z.string()).min(3, "Select at least 3 skills"),
  experience: z.record(z.string(), z.string().min(1, "Experience is required")),
  workingHours: z.object({
    start: z.string().min(1, "Start time is required"),
    end: z.string().min(1, "End time is required"),
  }),
  remotePreference: z.number().min(0).max(100),
  managerApproved: z.boolean().optional(),
  extraNotes: z.string().max(500, "Extra notes cannot exceed 500 characters").optional(),
});

const emergencySchema = z.object({
  contactName: z.string().min(1, "Contact Name is required"),
  relationship: z.string().min(1, "Relationship is required"),
  contactPhone: z.string().regex(/^\+\d{1,3}-\d{3}-\d{3}-\d{4}$/, "Phone Number must be like +1-123-456-7890"),
  guardianContact: z
    .object({
      name: z.string().min(1, "Guardian Name is required"),
      phone: z.string().regex(/^\+\d{1,3}-\d{3}-\d{3}-\d{4}$/, "Phone Number must be like +1-123-456-7890"),
    })
    .optional(),
});

const reviewSchema = z.object({
  confirmCorrect: z.literal(true, {
    message: "You must confirm all information is correct",
  }),
});

// Combined schema
const fullFormSchema = personalInfoSchema.merge(jobDetailsSchema).merge(skillsSchema).merge(emergencySchema).merge(reviewSchema);

type FormData = z.infer<typeof fullFormSchema>;

export default function Home() {
  const [currentStep, setCurrentStep] = useState(1);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreview, setImagePreview] = useState<string[]>([]);
  const [fieldTimes, setFieldTimes] = useState<Record<string, number>>({});
  const [fieldStartTime, setFieldStartTime] = useState<Record<string, number>>({});

  const form = useForm<FormData>({
    resolver: zodResolver(fullFormSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      dob: "",
      department: undefined,
      positionTitle: "",
      startDate: "",
      jobType: undefined,
      salary: 0,
      manager: "",
      primarySkills: [],
      experience: {},
      workingHours: {
        start: "",
        end: "",
      },
      remotePreference: 0,
      extraNotes: "",
      contactName: "",
      relationship: "",
      contactPhone: "",
      confirmCorrect: true,
    },
  });

  const watchedValues = form.watch();
  const {
    formState: { errors, isValid },
  } = form;

  // Field analytics
  const trackFieldStart = useCallback((fieldName: string) => {
    setFieldStartTime((prev) => ({
      ...prev,
      [fieldName]: Date.now(),
    }));
  }, []);

  const trackFieldEnd = useCallback(
    (fieldName: string) => {
      const startTime = fieldStartTime[fieldName];
      if (startTime) {
        const duration = Date.now() - startTime;
        setFieldTimes((prev) => ({
          ...prev,
          [fieldName]: (prev[fieldName] || 0) + duration,
        }));
      }
    },
    [fieldStartTime]
  );

  // Dynamic data based on selections
  const availableManagers = mockManagers.filter((manager) => manager.department === watchedValues.department);

  const availableSkills = watchedValues.department ? skillsByDepartment[watchedValues.department as keyof typeof skillsByDepartment] || [] : [];

  const userAge = watchedValues.dob ? calculateAge(watchedValues.dob) : 0;
  const showGuardianContact = userAge < 21;
  const showManagerApproval = watchedValues.remotePreference > 50;

  // Step validation
  const validateCurrentStep = () => {
    const currentStepFields: Record<number, string[]> = {
      1: ["name", "email", "phone", "dob"],
      2: ["department", "positionTitle", "startDate", "jobType", "salary", "manager"],
      3: ["primarySkills", "workingHours", "remotePreference"],
      4: ["contactName", "relationship", "contactPhone"],
      5: ["confirmCorrect"],
    };

    const fieldsToCheck = currentStepFields[currentStep] || [];
    return fieldsToCheck.every((field) => !errors[field as keyof typeof errors]);
  };

  const nextStep = () => {
    if (validateCurrentStep() && currentStep < 5) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const onSubmit = (data: FormData) => {
    console.log("Form submitted:", data);
    console.log("Field analytics:", fieldTimes);
  };

  // Progress indicator
  const renderProgressIndicator = () => (
    <div className="mb-8">
      <div className="flex justify-between items-center">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
              step <= currentStep ? "bg-primary border-primary text-white" : "border-gray-300 text-gray-300"
            }`}
          >
            {step}
          </div>
        ))}
      </div>
      <div className="mt-2 text-center text-sm text-gray-600">Step {currentStep} of 5</div>
    </div>
  );

  // Step 1: Personal Info
  const renderStep1 = () => (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold mb-6">Personal Information</h2>

      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Full Name *</FormLabel>
            <FormControl>
              <Input {...field} placeholder="Enter your full name" onFocus={() => trackFieldStart("name")} onBlur={() => trackFieldEnd("name")} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Email *</FormLabel>
            <FormControl>
              <Input
                type="email"
                {...field}
                placeholder="Enter your email"
                onFocus={() => trackFieldStart("email")}
                onBlur={() => trackFieldEnd("email")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="phone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Phone Number *</FormLabel>
            <FormControl>
              <Input {...field} placeholder="+1-123-456-7890" onFocus={() => trackFieldStart("phone")} onBlur={() => trackFieldEnd("phone")} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="dob"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Date of Birth *</FormLabel>
            <FormControl>
              <Input type="date" {...field} onFocus={() => trackFieldStart("dob")} onBlur={() => trackFieldEnd("dob")} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="profilePicture"
        render={() => (
          <FormItem>
            <FormLabel>Profile Picture (Optional)</FormLabel>
            <FormControl>
              <div className="flex items-center justify-center">
                {imagePreview?.length > 0 ? (
                  <ImagePreviewer setImageFiles={setImageFiles} imagePreview={imagePreview} setImagePreview={setImagePreview} />
                ) : (
                  <NCImageUploader
                    setImageFiles={(files) => {
                      setImageFiles(files);
                      if (files.length > 0) {
                        form.setValue("profilePicture", files[0]);
                        setImagePreview(files.map((file) => URL.createObjectURL(file)));
                      }
                    }}
                    setImagePreview={setImagePreview}
                    label="Profile picture"
                  />
                )}
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  // Step 2: Job Details
  const renderStep2 = () => (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold mb-6">Job Details</h2>

      <FormField
        control={form.control}
        name="department"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Department *</FormLabel>
            <FormControl>
              <select
                {...field}
                className="w-full p-2 border border-gray-300 rounded-md"
                onFocus={() => trackFieldStart("department")}
                onBlur={() => trackFieldEnd("department")}
              >
                <option value="">Select Department</option>
                <option value="Engineering">Engineering</option>
                <option value="Marketing">Marketing</option>
                <option value="Sales">Sales</option>
                <option value="HR">HR</option>
                <option value="Finance">Finance</option>
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="positionTitle"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Position Title *</FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder="Enter position title"
                onFocus={() => trackFieldStart("positionTitle")}
                onBlur={() => trackFieldEnd("positionTitle")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="startDate"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Start Date *</FormLabel>
            <FormControl>
              <Input type="date" {...field} onFocus={() => trackFieldStart("startDate")} onBlur={() => trackFieldEnd("startDate")} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="jobType"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Job Type *</FormLabel>
            <FormControl>
              <div className="space-y-2">
                {["Full-time", "Part-time", "Contract"].map((type) => (
                  <label key={type} className="flex items-center space-x-2">
                    <input type="radio" {...field} value={type} checked={field.value === type} onChange={() => field.onChange(type)} />
                    <span>{type}</span>
                  </label>
                ))}
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="salary"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Salary Expectation *{watchedValues.jobType === "Full-time" && " (Annual: $30,000 - $200,000)"}
              {watchedValues.jobType === "Contract" && " (Hourly: $50 - $150)"}
            </FormLabel>
            <FormControl>
              <Input
                type="number"
                {...field}
                onChange={(e) => field.onChange(Number(e.target.value))}
                placeholder={watchedValues.jobType === "Contract" ? "Hourly rate" : "Annual salary"}
                onFocus={() => trackFieldStart("salary")}
                onBlur={() => trackFieldEnd("salary")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {watchedValues.department && (
        <FormField
          control={form.control}
          name="manager"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Manager *</FormLabel>
              <FormControl>
                <select
                  {...field}
                  className="w-full p-2 border border-gray-300 rounded-md"
                  onFocus={() => trackFieldStart("manager")}
                  onBlur={() => trackFieldEnd("manager")}
                >
                  <option value="">Select Manager</option>
                  {availableManagers.map((manager) => (
                    <option key={manager.id} value={manager.id}>
                      {manager.name}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </div>
  );

  // Step 3: Skills & Preferences
  const renderStep3 = () => (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold mb-6">Skills & Preferences</h2>

      {watchedValues.department && (
        <FormField
          control={form.control}
          name="primarySkills"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Primary Skills * (Select at least 3)</FormLabel>
              <FormControl>
                <div className="grid grid-cols-2 gap-2">
                  {availableSkills.map((skill) => (
                    <label key={skill} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={field.value?.includes(skill) || false}
                        onChange={(e) => {
                          if (e.target.checked) {
                            field.onChange([...(field.value || []), skill]);
                          } else {
                            field.onChange(field.value?.filter((s) => s !== skill) || []);
                          }
                        }}
                      />
                      <span>{skill}</span>
                    </label>
                  ))}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {watchedValues.primarySkills?.map((skill) => (
        <FormField
          key={skill}
          control={form.control}
          name={`experience.${skill}` as any}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Years of experience in {skill} *</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder="e.g., 2 years"
                  onFocus={() => trackFieldStart(`experience.${skill}`)}
                  onBlur={() => trackFieldEnd(`experience.${skill}`)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ))}

      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="workingHours.start"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Preferred Start Time *</FormLabel>
              <FormControl>
                <Input
                  type="time"
                  {...field}
                  onFocus={() => trackFieldStart("workingHours.start")}
                  onBlur={() => trackFieldEnd("workingHours.start")}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="workingHours.end"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Preferred End Time *</FormLabel>
              <FormControl>
                <Input type="time" {...field} onFocus={() => trackFieldStart("workingHours.end")} onBlur={() => trackFieldEnd("workingHours.end")} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="remotePreference"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Remote Work Preference: {field.value}%</FormLabel>
            <FormControl>
              <input
                type="range"
                min="0"
                max="100"
                step="10"
                {...field}
                onChange={(e) => field.onChange(Number(e.target.value))}
                className="w-full"
                onFocus={() => trackFieldStart("remotePreference")}
                onBlur={() => trackFieldEnd("remotePreference")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {showManagerApproval && (
        <FormField
          control={form.control}
          name="managerApproved"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <label className="flex items-center space-x-2">
                  <input type="checkbox" checked={field.value || false} onChange={field.onChange} />
                  <span>Manager Approved for Remote Work</span>
                </label>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      <FormField
        control={form.control}
        name="extraNotes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Extra Notes (Optional, max 500 characters)</FormLabel>
            <FormControl>
              <textarea
                {...field}
                placeholder="Any additional information..."
                className="w-full p-2 border border-gray-300 rounded-md"
                rows={4}
                maxLength={500}
                onFocus={() => trackFieldStart("extraNotes")}
                onBlur={() => trackFieldEnd("extraNotes")}
              />
            </FormControl>
            <div className="text-sm text-gray-500">{field.value?.length || 0}/500 characters</div>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  // Step 4: Emergency Contact
  const renderStep4 = () => (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold mb-6">Emergency Contact</h2>

      <FormField
        control={form.control}
        name="contactName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Contact Name *</FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder="Enter contact name"
                onFocus={() => trackFieldStart("contactName")}
                onBlur={() => trackFieldEnd("contactName")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="relationship"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Relationship *</FormLabel>
            <FormControl>
              <select
                {...field}
                className="w-full p-2 border border-gray-300 rounded-md"
                onFocus={() => trackFieldStart("relationship")}
                onBlur={() => trackFieldEnd("relationship")}
              >
                <option value="">Select Relationship</option>
                {relationshipOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="contactPhone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Contact Phone *</FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder="+1-123-456-7890"
                onFocus={() => trackFieldStart("contactPhone")}
                onBlur={() => trackFieldEnd("contactPhone")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {showGuardianContact && (
        <div className="border-t pt-4">
          <h3 className="text-lg font-semibold mb-4">Guardian Contact (Required for under 21)</h3>

          <FormField
            control={form.control}
            name="guardianContact.name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Guardian Name *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Enter guardian name"
                    onFocus={() => trackFieldStart("guardianContact.name")}
                    onBlur={() => trackFieldEnd("guardianContact.name")}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="guardianContact.phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Guardian Phone *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="+1-123-456-7890"
                    onFocus={() => trackFieldStart("guardianContact.phone")}
                    onBlur={() => trackFieldEnd("guardianContact.phone")}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      )}
    </div>
  );

  // Step 5: Review & Submit
  const renderStep5 = () => {
    const selectedManager = mockManagers.find((m) => m.id === watchedValues.manager);

    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold mb-6">Review & Submit</h2>

        <div className="bg-gray-50 p-6 rounded-lg space-y-4">
          <div>
            <h3 className="font-semibold text-lg mb-2">Personal Information</h3>
            <p>
              <strong>Name:</strong> {watchedValues.name}
            </p>
            <p>
              <strong>Email:</strong> {watchedValues.email}
            </p>
            <p>
              <strong>Phone:</strong> {watchedValues.phone}
            </p>
            <p>
              <strong>Date of Birth:</strong> {watchedValues.dob}
            </p>
            <p>
              <strong>Age:</strong> {userAge} years old
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-2">Job Details</h3>
            <p>
              <strong>Department:</strong> {watchedValues.department}
            </p>
            <p>
              <strong>Position:</strong> {watchedValues.positionTitle}
            </p>
            <p>
              <strong>Start Date:</strong> {watchedValues.startDate}
            </p>
            <p>
              <strong>Job Type:</strong> {watchedValues.jobType}
            </p>
            <p>
              <strong>Salary:</strong> ${watchedValues.salary} {watchedValues.jobType === "Contract" ? "/hour" : "/year"}
            </p>
            <p>
              <strong>Manager:</strong> {selectedManager?.name}
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-2">Skills & Preferences</h3>
            <p>
              <strong>Skills:</strong> {watchedValues.primarySkills?.join(", ")}
            </p>
            <p>
              <strong>Working Hours:</strong> {watchedValues.workingHours?.start} - {watchedValues.workingHours?.end}
            </p>
            <p>
              <strong>Remote Preference:</strong> {watchedValues.remotePreference}%
            </p>
            {watchedValues.extraNotes && (
              <p>
                <strong>Notes:</strong> {watchedValues.extraNotes}
              </p>
            )}
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-2">Emergency Contact</h3>
            <p>
              <strong>Contact:</strong> {watchedValues.contactName}
            </p>
            <p>
              <strong>Relationship:</strong> {watchedValues.relationship}
            </p>
            <p>
              <strong>Phone:</strong> {watchedValues.contactPhone}
            </p>
            {showGuardianContact && watchedValues.guardianContact && (
              <div className="mt-2">
                <p>
                  <strong>Guardian:</strong> {watchedValues.guardianContact.name}
                </p>
                <p>
                  <strong>Guardian Phone:</strong> {watchedValues.guardianContact.phone}
                </p>
              </div>
            )}
          </div>
        </div>

        <FormField
          control={form.control}
          name="confirmCorrect"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <label className="flex items-center space-x-2">
                  <input type="checkbox" checked={field.value} onChange={field.onChange} />
                  <span>I confirm all information is correct *</span>
                </label>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    );
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      case 5:
        return renderStep5();
      default:
        return renderStep1();
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          {renderProgressIndicator()}

          <div className="min-h-[600px]">{renderCurrentStep()}</div>

          <div className="flex justify-between mt-8">
            <Button type="button" variant="outline" onClick={prevStep} disabled={currentStep === 1}>
              Previous
            </Button>

            {currentStep < 5 ? (
              <Button type="button" onClick={nextStep} disabled={!validateCurrentStep()}>
                Next
              </Button>
            ) : (
              <Button type="submit" disabled={!watchedValues.confirmCorrect}>
                Submit Application
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
