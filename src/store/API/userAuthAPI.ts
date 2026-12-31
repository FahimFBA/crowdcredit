import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import { supabase } from "../../config/supabase.config";
import { IProfileData, IUserAuth } from "@/types/interface";
import {
  AuthError,
  AuthResponse,
  AuthTokenResponsePassword,
} from "@supabase/supabase-js";
import { profileCreationInitialState } from "../InitialStates";

const supabaseUsersTableName = "users";
const UsersBucketName = "Users";

export const userAuthAPI = createApi({
  reducerPath: "userAuthAPI",
  baseQuery: fakeBaseQuery(),
  tagTypes: ["User"],

  endpoints: (builder) => ({
    logout: builder.mutation<string, void>({
      queryFn: async () => {
        try {
          await supabase.auth.signOut();
          return {
            data: "logged out successfully",
          };
        } catch (err) {
          return {
            error: (err as Error)?.message,
          };
        }
      },
      invalidatesTags: ["User"],
    }),
    getOneProfileData: builder.query<IProfileData, string>({
      queryFn: async (id) => {
        try {
          const { data, error } = await supabase
            .from(supabaseUsersTableName)
            .select("*")
            .eq("id", id)
            .single();

          if (error) {
            throw new Error(error.message);
          }

          return {
            data: data?.data,
          };
        } catch (err) {
          return {
            error: (err as Error)?.message,
          };
        }
      },
    }),
    sendEmailLinkSignin: builder.mutation<string, Pick<IUserAuth, "email">>({
      queryFn: async ({ email }) => {
        try {
          // Never look the email up from the client: the lookup itself would
          // reveal whether an account exists. The auth error is ignored for
          // the same reason, so the UI always shows the same response.
          await supabase.auth.signInWithOtp({
            email,
            options: {
              shouldCreateUser: false,
              emailRedirectTo: `${import.meta.env.VITE_APP_DOMAIN_URL}/reset-password`,
            },
          });

          return {
            data: "If an account with that email exists, a login link has been sent to it",
          };
        } catch (err) {
          return {
            error: (err as Error)?.message,
          };
        }
      },
    }),

    emailSignup: builder.mutation<AuthResponse["data"], IUserAuth>({
      queryFn: async ({ email, password }) => {
        try {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: `${import.meta.env.VITE_APP_DOMAIN_URL}/login`,
              data: profileCreationInitialState,
            },
          });

          if (error) {
            throw error; // Throw error if there's a Supabase error
          }

          return {
            data,
          };
        } catch (err) {
          return {
            error: err as AuthError,
          };
        }
      },
      invalidatesTags: ["User"],
    }),

    emailLogin: builder.mutation<AuthTokenResponsePassword["data"], IUserAuth>({
      queryFn: async ({ email, password }) => {
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (error) {
            throw new Error(error.message);
          }

          return {
            data,
          };
        } catch (err) {
          return {
            error: err as AuthError,
          };
        }
      },
      invalidatesTags: ["User"],
    }),

    sendResetPassWordEmail: builder.mutation<
      {
        title: string;
        description: string;
      },
      Pick<IUserAuth, "email">
    >({
      queryFn: async ({ email }) => {
        try {
          // Supabase only sends an email if the account exists. Do not look the
          // email up first or surface the error: either would reveal whether
          // an account exists.
          await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${import.meta.env.VITE_APP_DOMAIN_URL}/reset-password`,
          });

          return {
            data: {
              title: "Check your email",
              description:
                "If an account with that email exists, you'll receive instructions shortly.",
            },
          };
        } catch (err) {
          return {
            error: err as Error,
          };
        }
      },
      invalidatesTags: ["User"],
    }),
    setNewPassWord: builder.mutation<string, Pick<IUserAuth, "password">>({
      queryFn: async ({ password }) => {
        try {
          const { error } = await supabase.auth.updateUser({
            password,
          });

          if (error) {
            throw new Error(error.message);
          }

          return {
            data: "Successfully reset Password",
          };
        } catch (err) {
          return {
            error: (err as Error)?.message,
          };
        }
      },
      invalidatesTags: ["User"],
    }),

    getUserProfileDetails: builder.query<IProfileData, void>({
      queryFn: async () => {
        try {
          const { data, error } = await supabase.auth.getUser();
          if (error) {
            throw new Error(error.message);
          }
          return {
            data: data?.user?.user_metadata as IProfileData,
          };
        } catch (err) {
          return {
            error: (err as Error)?.message,
          };
        }
      },
      providesTags: ["User"],
    }),

    updateUserProfileDetails: builder.mutation<
      void,
      {
        data: IProfileData;
      }
    >({
      queryFn: async ({ data }) => {
        try {
          const { error } = await supabase.auth.updateUser({
            data,
          });

          if (error) {
            throw new Error(error.message);
          }

          return {
            data: undefined,
          };
        } catch (err) {
          return {
            error: (err as Error)?.message,
          };
        }
      },
      invalidatesTags: ["User"],
    }),

    // Upload profile picture image
    uploadProfilePicture: builder.mutation<
      string,
      {
        file: File;
        uid: string;
      }
    >({
      queryFn: async ({ file, uid }) => {
        try {
          const folderPath = `${uid}/profile-picture`;

          await supabase.storage
            .from(UsersBucketName)
            .upload(folderPath, file, {
              contentType: "image/*",
            });

          const { data: profilePictureUrl } = await supabase.storage
            .from(UsersBucketName)
            .createSignedUrl(folderPath, 600000, {
              transform: {
                width: 350,
                height: 350,
                // quality: 70,
                // format: "origin",
                resize: "cover",
              },
            });

          return {
            data: profilePictureUrl?.signedUrl,
          };
        } catch (err) {
          return {
            error: (err as Error)?.message,
          };
        }
      },
      invalidatesTags: ["User"],
    }),

    removeProfilePicture: builder.mutation<
      void,
      {
        uid: string;
      }
    >({
      queryFn: async ({ uid }) => {
        try {
          const folderPath = `${uid}/profile-picture`;
          await supabase.storage.from(UsersBucketName).remove([folderPath]);

          return {
            data: undefined,
          };
        } catch (err) {
          return {
            error: err as Error,
          };
        }
      },
      invalidatesTags: ["User"],
    }),
  }),
});

export const {
  useEmailLoginMutation,
  useLogoutMutation,
  useSendResetPassWordEmailMutation,
  useSetNewPassWordMutation,
  useSendEmailLinkSigninMutation,
  useUploadProfilePictureMutation,
  useRemoveProfilePictureMutation,
  useEmailSignupMutation,
  useGetUserProfileDetailsQuery,
  useUpdateUserProfileDetailsMutation,
  useGetOneProfileDataQuery,
} = userAuthAPI;
