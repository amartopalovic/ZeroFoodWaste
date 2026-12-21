import type { UseMutationResult } from '@tanstack/react-query'
import {
  type DefaultValues,
  type FieldValues,
  type Path,
  type Resolver,
  useForm,
} from 'react-hook-form'
import { ApiError } from '../utils/api.ts'

type SubmitFormOptions<Values extends FieldValues, Data, Result> = {
  resolver: Resolver<Values, unknown, Data>
  defaultValues: DefaultValues<Values>
  mutation: UseMutationResult<Result, Error, Data>
  // What the form holds after a successful save
  getNextValues: (result: Result) => Values
}

// What the forms of the Settings page, the dashboard and the password reset do: check the
// fields with the shared rules, send them, and show the answer. A FormSection takes
// sectionProps as they are.
export function useSubmitForm<Values extends FieldValues, Data, Result>({
  resolver,
  defaultValues,
  mutation,
  getNextValues,
}: SubmitFormOptions<Values, Data, Result>) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<Values, unknown, Data>({ resolver, defaultValues })

  const onSubmit = handleSubmit((data) =>
    mutation.mutate(data, {
      onSuccess: (result) => reset(getNextValues(result)),
      onError: (error) => {
        getFieldErrors(error).forEach(({ field, message }, index) =>
          setError(
            field as Path<Values>,
            { message },
            { shouldFocus: index === 0 },
          ),
        )
      },
    }),
  )

  return {
    handleSubmit,
    reset,
    register,
    // For a field that is not an input, such as a pin on the map
    control,
    errors,
    sectionProps: {
      onSubmit,
      isPending: mutation.isPending,
      // An error about a field is shown under that field instead.
      errorMessage:
        getFieldErrors(mutation.error).length === 0
          ? mutation.error?.message
          : undefined,
      // Until something is typed again
      isSaved: mutation.isSuccess && !isDirty,
    },
  }
}

// The fields the server refused. Empty when the error is about something else.
export function getFieldErrors(error: Error | null) {
  return error instanceof ApiError ? error.fieldErrors : []
}
