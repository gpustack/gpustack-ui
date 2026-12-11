import { registerRouteConfigAtom } from '@/atoms/routes';
import { modelCategoriesMap } from '@/pages/llmodels/config';
import { useNavigate } from '@umijs/max';
import { useAtom } from 'jotai';
import { isDecisionServiceType } from '../config/providers';

const useRegisterRoute = () => {
  const navigate = useNavigate();
  const [, setRegisterRouteConfig] = useAtom(registerRouteConfigAtom);

  const handleRegisterRoute = (record: any) => {
    const model = record.models?.[0] || {};
    // A decision service's engines are only legitimate targets of a route in
    // the "decision" category (the backend rejects them as inference
    // targets), so the category is pinned rather than read from the model.
    const isDecisionService = isDecisionServiceType(record.config?.type);
    const initialValues = {
      name: model.name || '',
      categories: [
        isDecisionService
          ? modelCategoriesMap.decision
          : model.category || modelCategoriesMap.llm
      ],
      routeTargets: [
        {
          weight: 100,
          overridden_model_name: model.name,
          provider_id: record.id
        }
      ]
    };
    setRegisterRouteConfig({
      initialValues,
      create: true
    });
    navigate('/gateway/routes');
  };

  return {
    handleRegisterRoute
  };
};

export default useRegisterRoute;
