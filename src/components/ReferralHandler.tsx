import { useEffect } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";

const ReferralHandler = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const refCode = searchParams.get("ref");

  useEffect(() => {
    if (refCode) {
      localStorage.setItem("referralCode", refCode);
      console.log("Captured referral code:", refCode);
      
      // If we are on /register, we can redirect to / which will open the modal
      // but the route itself now exists in App.tsx
    }
  }, [refCode]);

  return null;
};

export default ReferralHandler;
