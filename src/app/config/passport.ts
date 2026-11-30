import bcrypt from "bcryptjs";
import passport from "passport";
import {
  Profile,
  Strategy as GoogleStrategy,
  VerifyCallback,
} from "passport-google-oauth20";
import { Strategy as LocalStrategy } from "passport-local";
import { IsActive, Role } from "../modules/user/user.interface";
import { User } from "../modules/user/user.model";
import { envVars } from "./env";

export const isGoogleOAuthConfigured = Boolean(
  envVars.GOOGLE.CLIENT_ID && envVars.GOOGLE.CLIENT_SECRET
);

passport.use(
  new LocalStrategy(
    {
      usernameField: "email",
      passwordField: "password",
    },
    async (email: string, password: string, done) => {
      try {
        const user = await User.findOne({ email: email.toLowerCase() }).select(
          "+password"
        );

        if (!user) {
          return done(null, false, { message: "User does not exist" });
        }

        if (!user.isVerified) {
          return done(null, false, { message: "User is not verified" });
        }

        if (
          user.isActive === IsActive.BLOCKED ||
          user.isActive === IsActive.INACTIVE
        ) {
          return done(null, false, { message: `User is ${user.isActive}` });
        }

        if (user.isDeleted) {
          return done(null, false, { message: "User is deleted" });
        }

        const isGoogleAuthenticated = user.auths?.some(
          (providerObj) => providerObj.provider === "google"
        );

        if (isGoogleAuthenticated && !user.password) {
          return done(null, false, {
            message:
              "You have authenticated through Google. Please login with Google and set a password first.",
          });
        }

        const isPasswordMatched = await bcrypt.compare(
          password,
          user.password || ""
        );

        if (!isPasswordMatched) {
          return done(null, false, { message: "Password does not match" });
        }

        return done(null, {
          userId: user._id,
          email: user.email,
          role: user.role,
          userDoc: user,
        });
      } catch (error) {
        return done(error);
      }
    }
  )
);

if (isGoogleOAuthConfigured) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: envVars.GOOGLE.CLIENT_ID,
        clientSecret: envVars.GOOGLE.CLIENT_SECRET,
        callbackURL: envVars.GOOGLE.CALLBACK_URL,
      },
      async (
        _accessToken: string,
        _refreshToken: string,
        profile: Profile,
        done: VerifyCallback
      ) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();
          if (!email) {
            return done(null, false, {
              message: "No email found from Google profile",
            });
          }

          let user = await User.findOne({ email });

          if (user && user.isDeleted) {
            return done(null, false, { message: "User is deleted" });
          }

          if (
            user &&
            (user.isActive === IsActive.BLOCKED ||
              user.isActive === IsActive.INACTIVE)
          ) {
            return done(null, false, { message: `User is ${user.isActive}` });
          }

          if (!user) {
            user = await User.create({
              email,
              name: profile.displayName || email.split("@")[0],
              picture: profile.photos?.[0]?.value,
              role: Role.USER,
              isActive: IsActive.ACTIVE,
              isVerified: true,
              isDonor: false,
              isAvailable: false,
              auths: [
                {
                  provider: "google",
                  providerId: profile.id,
                },
              ],
            });
          } else {
            const hasGoogleProvider = user.auths?.some(
              (a) => a.provider === "google"
            );
            if (!hasGoogleProvider) {
              user.auths = [
                ...(user.auths || []),
                { provider: "google", providerId: profile.id },
              ];
            }
            if (!user.isVerified) {
              user.isVerified = true;
            }
            if (!user.picture && profile.photos?.[0]?.value) {
              user.picture = profile.photos[0].value;
            }
            await user.save();
          }

          return done(null, {
            userId: user._id,
            email: user.email,
            role: user.role,
          });
        } catch (error) {
          return done(error as Error);
        }
      }
    )
  );
}

passport.serializeUser((user: any, done) => {
  done(null, user.userId || user._id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await User.findById(id).select("-password").lean();
    if (!user) return done(null, false);
    done(null, {
      userId: user._id,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    done(error);
  }
});
