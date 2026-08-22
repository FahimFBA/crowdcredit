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
// i built this using the sql editor in supabase 👇
const supabaseAuthUsersTableName = "auth_users_database";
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
          // first check if user exists in the database
          const { data } = await supabase
            .from(supabaseUsersTableName)
            .select("email")
            .eq("email", email)
            .single();

          // only send the link if the user exists, but respond identically
          // either way so the response can't be used to enumerate accounts
          if (data != null) {
            await supabase.auth.signInWithOtp({
              email,
              options: {
                // set this to false if you do not want the user to be automatically signed up
                shouldCreateUser: true,
                emailRedirectTo: `${import.meta.env.VITE_APP_DOMAIN_URL}/reset-password`,
              },
            });
          }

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
          // first check if user exists in the database table
          const { data } = await supabase
            .from(supabaseUsersTableName)
            .select("email")
            .eq("email", email)
            .single();
          const userExistsInDb = data !== null ? true : false;

          // then check if user exists in the authentication table. Means, if user already has an account
          const accountExists: boolean = await supabase
            .from(supabaseAuthUsersTableName)
            .select("id")
            .eq("email", email)
            .then((res) =>
              (
                res as {
                  data: { id: string }[];
                }
              )?.data?.length > 0
                ? true
                : false,
            );
          // send the appropriate email if an account exists, but always
          // respond with the same generic message so the response can't
          // be used to enumerate which emails have accounts
          if (accountExists && userExistsInDb) {
            await supabase.auth.resetPasswordForEmail(email, {
              redirectTo: `${import.meta.env.VITE_APP_DOMAIN_URL}/reset-password`,
            });
          } else if (userExistsInDb && !accountExists) {
            await supabase.auth.admin.inviteUserByEmail(email, {
              redirectTo: `${import.meta.env.VITE_APP_DOMAIN_URL}/reset-password`,
            });
          }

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
