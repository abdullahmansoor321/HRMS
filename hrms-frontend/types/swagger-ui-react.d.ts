declare module 'swagger-ui-react' {
    import { ComponentType } from 'react';

    interface SwaggerUIProps {
        url?: string;
        spec?: object;
        docExpansion?: 'list' | 'full' | 'none';
        defaultModelsExpandDepth?: number;
        defaultModelExpandDepth?: number;
        displayOperationId?: boolean;
        filter?: boolean | string;
        showExtensions?: boolean;
        showCommonExtensions?: boolean;
        tryItOutEnabled?: boolean;
        supportedSubmitMethods?: string[];
        onComplete?: () => void;
        requestInterceptor?: (req: unknown) => unknown;
        responseInterceptor?: (res: unknown) => unknown;
        presets?: unknown[];
        plugins?: unknown[];
        layout?: string;
        deepLinking?: boolean;
        validatorUrl?: string | null;
    }

    const SwaggerUI: ComponentType<SwaggerUIProps>;
    export default SwaggerUI;
}
