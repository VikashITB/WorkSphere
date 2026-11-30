"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { FormField } from "@/components/forms/form-field";
import { TextInput } from "@/components/forms/text-input";
import { TextArea } from "@/components/forms/text-area";

import {
  projectSchema,
  type ProjectFormValues,
} from "./project-schema";

interface ProjectFormProps {
  onSuccess?: (values: ProjectFormValues) => void;
  onCancel?: () => void;
}

export function ProjectForm({ onSuccess, onCancel }: ProjectFormProps) {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      description: "",
      priority: "medium",
    },
  });

  function onSubmit(values: ProjectFormValues) {
    console.log("Validated project:", values);
    setSubmitted(true);
    onSuccess?.(values);
    reset({ name: "", description: "", priority: "medium" });
  }

  function handleReset() {
    reset();
    setSubmitted(false);
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

      <div className="mb-7">
        <h2 id="create-project-title" className="text-lg font-bold text-slate-900">
          Create a new project
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Enter the basic details for your project.
        </p>
      </div>

      {submitted && (
        <div
          role="status"
          className="mb-6 flex gap-3 rounded-xl border border-green-200 bg-green-50 p-4"
        >
          <CheckCircle2 className="shrink-0 text-green-600" size={20} />
          <div>
            <p className="text-sm font-semibold text-green-800">
              Validation successful!
            </p>
            <p className="mt-1 text-xs text-green-700">
              Form data passed validation. This is a local demonstration;
              the project has not been saved to a database.
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-6"
      >

        <FormField
          id="name"
          label="Project name"
          required
          error={errors.name?.message}
        >
          <TextInput
            id="name"
            placeholder="e.g. Website Redesign"
            maxLength={80}
            {...register("name")}
            error={errors.name?.message}
          />
        </FormField>

        <FormField
          id="description"
          label="Description"
          hint="Maximum 300 characters."
          error={errors.description?.message}
        >
          <TextArea
            id="description"
            rows={4}
            placeholder="Describe the project objectives..."
            maxLength={300}
            {...register("description")}
            error={errors.description?.message}
          />
        </FormField>

        <FormField
          id="priority"
          label="Project priority"
          required
          error={errors.priority?.message}
        >
          <select
            id="priority"
            {...register("priority")}
            aria-invalid={Boolean(errors.priority)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </FormField>

        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 size={17} className="animate-spin" />
            ) : null}
            Create project
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw size={16} />
            Reset form
          </button>
        </div>
      </form>
    </div>
  );
}
